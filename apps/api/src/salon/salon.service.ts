import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AppointmentStatus, CatalogItemType, MembershipRole, Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { DatabaseService } from '../database/database.service';
import { AuthenticatedRequest } from '../auth/auth.types';
import { AppointmentDto, AppointmentQueryDto, BranchDto, CreateStaffMemberDto, CustomerDto, CustomerQueryDto, ScheduleDto, ServiceDto, StaffDto, TimeOffDto, UpdateAppointmentDto, UpdateBranchDto, UpdateBusinessDto, UpdateCatalogItemDto, UpdateStaffMemberDto } from './dto';

const activeStatuses = { notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] };
const phoneDigits = (value?: string | null) => (value ?? '').replace(/\D/g, '');
const phoneMatchKey = (value?: string | null) => {
  const digits = phoneDigits(value);
  return digits.length >= 9 ? digits.slice(-9) : digits;
};

@Injectable()
export class SalonService {
  constructor(private readonly db: DatabaseService) {}

  async profile(tenantId: string) {
    return this.db.tenant.findUnique({ where: { id: tenantId }, include: { branches: true } });
  }

  async updateProfile(tenantId: string, dto: UpdateBusinessDto) {
    return this.db.tenant.update({ where: { id: tenantId }, data: dto });
  }

  async branches(tenantId: string) {
    return this.db.branch.findMany({ where: { tenantId }, orderBy: { name: 'asc' } });
  }

  async createBranch(tenantId: string, dto: BranchDto) {
    return this.db.branch.create({ data: { tenantId, ...dto } });
  }

  async updateBranch(tenantId: string, id: string, dto: UpdateBranchDto) {
    const existing = await this.db.branch.findFirst({ where: { id, tenantId } });
    if (!existing) throw new NotFoundException('Branch not found');
    return this.db.branch.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.code !== undefined ? { code: dto.code.trim() } : {}),
        ...(dto.address !== undefined ? { address: dto.address.trim() || null } : {}),
        ...(dto.timezone !== undefined ? { timezone: dto.timezone.trim() || 'Asia/Colombo' } : {}),
      },
    });
  }

  async deleteBranch(tenantId: string, id: string) {
    const existing = await this.db.branch.findFirst({ where: { id, tenantId } });
    if (!existing) throw new NotFoundException('Branch not found');
    const [staffCount, appointmentCount, saleCount, shiftCount] = await Promise.all([
      this.db.staffProfile.count({ where: { tenantId, branchId: id } }),
      this.db.appointment.count({ where: { tenantId, branchId: id } }),
      this.db.sale.count({ where: { tenantId, branchId: id } }),
      this.db.cashShift.count({ where: { tenantId, branchId: id } }),
    ]);
    if (staffCount || appointmentCount || saleCount || shiftCount) {
      throw new ConflictException('Cannot delete a branch that has staff, appointments, sales, or shifts.');
    }
    await this.db.branch.delete({ where: { id } });
    return { deleted: true, id };
  }

  async services(tenantId: string, query: CustomerQueryDto) {
    const where: Prisma.CatalogItemWhereInput = { tenantId, type: CatalogItemType.SERVICE, ...(query.search ? { name: { contains: query.search, mode: 'insensitive' } } : {}) };
    const [items, total] = await this.db.$transaction([this.db.catalogItem.findMany({ where, orderBy: { name: 'asc' }, skip: query.offset, take: query.limit }), this.db.catalogItem.count({ where })]);
    return { items, total, limit: query.limit, offset: query.offset };
  }

  async createService(tenantId: string, dto: ServiceDto) {
    return this.db.catalogItem.create({ data: { tenantId, name: dto.name, category: dto.category, description: dto.description, type: CatalogItemType.SERVICE, priceLkr: dto.priceLkr, durationMinutes: dto.durationMinutes } });
  }

  async updateService(tenantId: string, id: string, dto: Partial<ServiceDto>) {
    const result = await this.db.catalogItem.updateMany({ where: { id, tenantId, type: CatalogItemType.SERVICE }, data: dto });
    if (!result.count) throw new NotFoundException('Service not found');
    return this.db.catalogItem.findFirstOrThrow({ where: { id, tenantId } });
  }

  async updateCatalogItem(tenantId: string, id: string, dto: UpdateCatalogItemDto) {
    const existing = await this.db.catalogItem.findFirst({ where: { id, tenantId } });
    if (!existing) throw new NotFoundException('Catalog item not found');
    return this.db.catalogItem.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.category !== undefined ? { category: dto.category.trim() || null } : {}),
        ...(dto.description !== undefined ? { description: dto.description.trim() || null } : {}),
        ...(dto.priceLkr !== undefined ? { priceLkr: dto.priceLkr } : {}),
        ...(dto.durationMinutes !== undefined ? { durationMinutes: dto.durationMinutes } : {}),
        ...(dto.trackInventory !== undefined ? { trackInventory: dto.trackInventory } : {}),
        ...(dto.stockQuantity !== undefined ? { stockQuantity: dto.stockQuantity } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
      },
    });
  }

  async deleteCatalogItem(tenantId: string, id: string) {
    const existing = await this.db.catalogItem.findFirst({ where: { id, tenantId } });
    if (!existing) throw new NotFoundException('Catalog item not found');
    const [appointmentCount, saleLineCount] = await Promise.all([
      this.db.appointment.count({ where: { tenantId, serviceId: id } }),
      this.db.saleLine.count({ where: { tenantId, catalogItemId: id } }),
    ]);
    if (appointmentCount || saleLineCount) {
      await this.db.catalogItem.update({ where: { id }, data: { active: false } });
      return { deleted: true, archived: true, id };
    }
    await this.db.catalogItem.delete({ where: { id } });
    return { deleted: true, archived: false, id };
  }

  async customers(tenantId: string, query: CustomerQueryDto) {
    const where: Prisma.CustomerWhereInput = { tenantId, ...(query.search ? { OR: [{ firstName: { contains: query.search, mode: 'insensitive' } }, { lastName: { contains: query.search, mode: 'insensitive' } }, { phone: { contains: query.search } }] } : {}) };
    const orderBy: Prisma.CustomerOrderByWithRelationInput[] =
      query.sort === 'loyalty_asc'
        ? [{ loyaltyPoints: 'asc' }, { createdAt: 'desc' }]
        : query.sort === 'loyalty_desc'
          ? [{ loyaltyPoints: 'desc' }, { createdAt: 'desc' }]
          : query.sort === 'name'
            ? [{ firstName: 'asc' }, { lastName: 'asc' }]
            : [{ createdAt: 'desc' }];
    const [items, total] = await this.db.$transaction([
      this.db.customer.findMany({ where, orderBy, skip: query.offset, take: query.limit, include: { _count: { select: { appointments: true } } } }),
      this.db.customer.count({ where }),
    ]);
    return { items, total, limit: query.limit, offset: query.offset };
  }

  async lookupCustomerByPhone(tenantId: string, phone: string) {
    const customer = await this.findCustomerByPhone(this.db, tenantId, phone);
    return { found: !!customer, customer };
  }

  async createCustomer(tenantId: string, dto: CustomerDto) {
    return this.db.customer.create({ data: { tenantId, ...dto }, include: { _count: { select: { appointments: true } } } });
  }

  async customer(tenantId: string, id: string) {
    const customer = await this.db.customer.findFirst({ where: { id, tenantId }, include: { _count: { select: { appointments: true } }, appointments: { orderBy: { startsAt: 'desc' }, take: 50, include: { service: true, appointmentServices: { include: { service: true } }, staffProfile: { include: { user: { select: { displayName: true } } } } } } } });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async staff(tenantId: string) {
    return this.db.staffProfile.findMany({ where: { tenantId, active: true }, include: { user: { select: { id: true, displayName: true, email: true } }, branch: true, schedules: true, timeOff: { orderBy: { startsAt: 'asc' }, take: 20 } }, orderBy: { createdAt: 'asc' } });
  }

  async createStaff(tenantId: string, dto: StaffDto) {
    const membership = await this.db.membership.findUnique({ where: { tenantId_userId: { tenantId, userId: dto.userId } } });
    if (!membership) throw new ForbiddenException('Staff user is not a member of this business');
    return this.db.staffProfile.create({ data: { tenantId, userId: dto.userId, branchId: dto.branchId, title: dto.title } });
  }

  async createStaffMember(tenantId: string, dto: CreateStaffMemberDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.db.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('A user with this email already exists');
    const branch = await this.db.branch.findFirst({ where: { id: dto.branchId, tenantId } });
    if (!branch) throw new NotFoundException('Branch not found');
    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    return this.db.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { email, displayName: dto.displayName.trim(), passwordHash, emailVerifiedAt: new Date() } });
      await tx.membership.create({ data: { tenantId, userId: user.id, role: dto.role } });
      return tx.staffProfile.create({ data: { tenantId, userId: user.id, branchId: dto.branchId, title: dto.title?.trim() || null }, include: { user: { select: { id: true, displayName: true, email: true } }, branch: true } });
    });
  }

  async updateStaffMember(tenantId: string, id: string, dto: UpdateStaffMemberDto) {
    const existing = await this.db.staffProfile.findFirst({ where: { id, tenantId } });
    if (!existing) throw new NotFoundException('Staff profile not found');
    if (dto.branchId) {
      const branch = await this.db.branch.findFirst({ where: { id: dto.branchId, tenantId } });
      if (!branch) throw new NotFoundException('Branch not found');
    }
    return this.db.$transaction(async (tx) => {
      if (dto.displayName !== undefined) {
        await tx.user.update({ where: { id: existing.userId }, data: { displayName: dto.displayName.trim() } });
      }
      if (dto.role !== undefined) {
        await tx.membership.updateMany({ where: { tenantId, userId: existing.userId }, data: { role: dto.role } });
      }
      return tx.staffProfile.update({
        where: { id },
        data: {
          ...(dto.branchId !== undefined ? { branchId: dto.branchId } : {}),
          ...(dto.title !== undefined ? { title: dto.title.trim() || null } : {}),
          ...(dto.active !== undefined ? { active: dto.active } : {}),
        },
        include: { user: { select: { id: true, displayName: true, email: true } }, branch: true },
      });
    });
  }

  async deleteStaffMember(tenantId: string, id: string) {
    const existing = await this.db.staffProfile.findFirst({ where: { id, tenantId } });
    if (!existing) throw new NotFoundException('Staff profile not found');
    const [appointmentCount, saleLineCount] = await Promise.all([
      this.db.appointment.count({ where: { tenantId, staffProfileId: id } }),
      this.db.saleLine.count({ where: { tenantId, assignedStaffProfileId: id } }),
    ]);
    return this.db.$transaction(async (tx) => {
      await tx.membership.deleteMany({ where: { tenantId, userId: existing.userId } });
      if (appointmentCount || saleLineCount) {
        await tx.staffProfile.update({ where: { id }, data: { active: false } });
        return { deleted: true, archived: true, id };
      }
      await tx.staffProfile.delete({ where: { id } });
      return { deleted: true, archived: false, id };
    });
  }

  async schedule(tenantId: string, staffId: string, dto: ScheduleDto) {
    await this.assertStaff(tenantId, staffId, dto.branchId);
    if (dto.startsAt >= dto.endsAt) throw new ConflictException('Schedule end must be after start');
    return this.db.staffSchedule.upsert({ where: { tenantId_staffId_dayOfWeek: { tenantId, staffId, dayOfWeek: dto.dayOfWeek } }, create: { tenantId, staffId, ...dto }, update: { branchId: dto.branchId, startsAt: dto.startsAt, endsAt: dto.endsAt } });
  }

  async timeOff(tenantId: string, staffId: string, dto: TimeOffDto) {
    await this.assertStaff(tenantId, staffId, dto.branchId);
    const startsAt = new Date(dto.startsAt); const endsAt = new Date(dto.endsAt);
    if (startsAt >= endsAt) throw new ConflictException('Time off end must be after start');
    return this.db.staffTimeOff.create({ data: { tenantId, staffId, branchId: dto.branchId, startsAt, endsAt, reason: dto.reason } });
  }

  async appointments(tenantId: string, query: AppointmentQueryDto, userId?: string, role?: MembershipRole) {
    const staffProfileId = await this.scopedStaffId(tenantId, userId, role, query.staffProfileId);
    const where: Prisma.AppointmentWhereInput = { tenantId, startsAt: { gte: new Date(query.from), lt: new Date(query.to) }, ...(staffProfileId ? { staffProfileId } : {}), ...(query.status ? { status: query.status } : {}) };
    const [items, total] = await this.db.$transaction([this.db.appointment.findMany({ where, include: { customer: true, service: true, appointmentServices: { include: { service: true } }, staffProfile: { include: { user: { select: { displayName: true } } } }, branch: true }, orderBy: { startsAt: 'asc' }, skip: query.offset, take: query.limit }), this.db.appointment.count({ where })]);
    return { items, total, limit: query.limit, offset: query.offset };
  }

  async appointment(tenantId: string, id: string, userId?: string, role?: MembershipRole) {
    const staffProfileId = await this.scopedStaffId(tenantId, userId, role);
    const item = await this.db.appointment.findFirst({ where: { id, tenantId, ...(staffProfileId ? { staffProfileId } : {}) }, include: { customer: true, service: true, appointmentServices: { include: { service: true } }, staffProfile: { include: { user: { select: { displayName: true } } } }, branch: true } });
    if (!item) throw new NotFoundException('Appointment not found');
    return item;
  }

  async createAppointment(tenantId: string, dto: AppointmentDto, userId?: string, role?: MembershipRole) {
    if (!dto.customerId && !dto.customer?.firstName?.trim()) {
      throw new BadRequestException('Select an existing customer or enter new customer details');
    }
    const staffProfileId = await this.scopedStaffId(tenantId, userId, role, dto.staffProfileId);
    const serviceIds = this.resolveAppointmentServiceIds(dto.serviceIds, dto.serviceId);
    const { durationMinutes } = await this.loadAppointmentServices(tenantId, serviceIds);
    const startsAt = new Date(dto.startsAt); const endsAt = new Date(startsAt.getTime() + durationMinutes * 60000);
    if (startsAt <= new Date()) throw new ConflictException('Appointment must be in the future');
    if (!(await this.db.branch.findFirst({ where: { id: dto.branchId, tenantId } }))) throw new NotFoundException('Branch not found');
    if (staffProfileId) await this.assertStaff(tenantId, staffProfileId, dto.branchId);
    return this.db.$transaction(async (tx) => {
      if (staffProfileId) await this.assertNoConflict(tx, tenantId, staffProfileId, startsAt, endsAt);
      const customerId = await this.resolveOrCreateCustomer(tx, tenantId, dto);
      const created = await tx.appointment.create({
        data: { tenantId, branchId: dto.branchId, customerId, serviceId: serviceIds[0], staffProfileId, startsAt, endsAt, notes: dto.notes },
      });
      await tx.appointmentService.createMany({ data: serviceIds.map((serviceId) => ({ tenantId, appointmentId: created.id, serviceId })) });
      await tx.customer.update({ where: { id: customerId }, data: { loyaltyPoints: { increment: 10 } } });
      return tx.appointment.findUniqueOrThrow({ where: { id: created.id }, include: { customer: true, service: true, appointmentServices: { include: { service: true } }, staffProfile: { include: { user: { select: { displayName: true } } } } } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async updateAppointment(tenantId: string, id: string, dto: UpdateAppointmentDto, userId?: string, role?: MembershipRole) {
    const scopedStaffId = await this.scopedStaffId(tenantId, userId, role, dto.staffProfileId);
    const current = await this.db.appointment.findFirst({ where: { id, tenantId, ...(scopedStaffId ? { staffProfileId: scopedStaffId } : {}) }, include: { appointmentServices: { select: { serviceId: true } } } });
    if (!current) throw new NotFoundException('Appointment not found');
    if (dto.status === AppointmentStatus.CANCELLED || dto.status === AppointmentStatus.NO_SHOW) {
      return this.db.$transaction(async (tx) => {
        const updated = await tx.appointment.update({ where: { id }, data: { status: dto.status } });
        if (current.status !== AppointmentStatus.CANCELLED && current.status !== AppointmentStatus.NO_SHOW) {
          const customer = await tx.customer.findUnique({ where: { id: current.customerId }, select: { loyaltyPoints: true } });
          if (customer) {
            await tx.customer.update({ where: { id: current.customerId }, data: { loyaltyPoints: Math.max(0, customer.loyaltyPoints - 10) } });
          }
        }
        return updated;
      });
    }
    const serviceIds = this.resolveAppointmentServiceIds(dto.serviceIds, dto.serviceId, current.appointmentServices.map((item) => item.serviceId), current.serviceId);
    const { durationMinutes } = await this.loadAppointmentServices(tenantId, serviceIds);
    const serviceId = serviceIds[0];
    const startsAt = dto.startsAt ? new Date(dto.startsAt) : current.startsAt; const endsAt = new Date(startsAt.getTime() + durationMinutes * 60000); const staffId = scopedStaffId ?? (dto.staffProfileId === undefined ? current.staffProfileId : dto.staffProfileId);
    await this.assertReferences(tenantId, dto.branchId ?? current.branchId, dto.customerId ?? current.customerId, staffId);
    return this.db.$transaction(async (tx) => {
      if (staffId) await this.assertNoConflict(tx, tenantId, staffId, startsAt, endsAt, id);
      await tx.appointment.update({ where: { id }, data: { serviceId, startsAt, endsAt, branchId: dto.branchId ?? current.branchId, customerId: dto.customerId ?? current.customerId, staffProfileId: staffId, ...(dto.notes !== undefined ? { notes: dto.notes } : {}), ...(dto.status !== undefined ? { status: dto.status } : {}) } });
      await tx.appointmentService.deleteMany({ where: { tenantId, appointmentId: id } });
      await tx.appointmentService.createMany({ data: serviceIds.map((selectedServiceId) => ({ tenantId, appointmentId: id, serviceId: selectedServiceId })) });
      const updated = await tx.appointment.findUniqueOrThrow({ where: { id }, include: { customer: true, service: true, appointmentServices: { include: { service: true } }, staffProfile: { include: { user: { select: { displayName: true } } } } } });
      if (dto.status === AppointmentStatus.COMPLETED && current.status !== AppointmentStatus.COMPLETED) {
        await tx.customer.update({ where: { id: updated.customerId }, data: { loyaltyPoints: { increment: 10 } } });
      }
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async dashboard(tenantId: string, userId: string, role: MembershipRole, from: string, to: string) {
    const staffProfileId = await this.scopedStaffId(tenantId, userId, role);
    const where = { tenantId, startsAt: { gte: new Date(from), lt: new Date(to) }, ...(staffProfileId ? { staffProfileId } : {}) };
    const [total, completed, cancelled, upcoming] = await Promise.all([this.db.appointment.count({ where }), this.db.appointment.count({ where: { ...where, status: AppointmentStatus.COMPLETED } }), this.db.appointment.count({ where: { ...where, status: AppointmentStatus.CANCELLED } }), this.db.appointment.count({ where: { ...where, status: { in: [AppointmentStatus.BOOKED, AppointmentStatus.CONFIRMED] } } })]);
    return { total, completed, cancelled, upcoming };
  }

  async jobs(tenantId: string, userId?: string, staffProfileId?: string) {
    const id = staffProfileId ?? (userId ? (await this.db.staffProfile.findFirst({ where: { tenantId, userId, active: true }, select: { id: true } }))?.id : undefined);
    if (!id) throw new NotFoundException('Staff profile not found');
    const [staff, appointments, sales] = await Promise.all([
      this.db.staffProfile.findFirst({ where: { tenantId, id }, include: { user: { select: { id: true, displayName: true, email: true } }, branch: { select: { name: true } } } }),
      this.db.appointment.findMany({ where: { tenantId, staffProfileId: id, status: AppointmentStatus.COMPLETED }, include: { customer: true, service: true, appointmentServices: { include: { service: true } } }, orderBy: { startsAt: 'desc' }, take: 100 }),
      this.db.saleLine.findMany({ where: { tenantId, assignedStaffProfileId: id, sale: { status: 'COMPLETED' } }, include: { sale: { select: { id: true, receiptNumber: true, createdAt: true, customerName: true } } }, orderBy: { createdAt: 'desc' }, take: 100 }),
    ]);
    if (!staff) throw new NotFoundException('Staff profile not found');
    return { staff, appointments, sales };
  }
  private async scopedStaffId(tenantId: string, userId?: string, role?: MembershipRole, requested?: string) {
    if (!userId || role === MembershipRole.OWNER || role === MembershipRole.MANAGER) return requested;
    const staff = await this.db.staffProfile.findFirst({ where: { tenantId, userId, active: true }, select: { id: true } });
    if (!staff) throw new ForbiddenException('Active staff profile required');
    if (requested && requested !== staff.id) throw new ForbiddenException('You can only access your own staff records');
    return staff.id;
  }
  private async findCustomerByPhone(db: Prisma.TransactionClient | DatabaseService, tenantId: string, phone: string) {
    const key = phoneMatchKey(phone);
    if (key.length < 3) return null;
    const candidates = await db.customer.findMany({
      where: { tenantId, phone: { not: null } },
      include: { _count: { select: { appointments: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return candidates.find((item) => phoneMatchKey(item.phone) === key) ?? null;
  }

  private async resolveOrCreateCustomer(tx: Prisma.TransactionClient, tenantId: string, dto: AppointmentDto) {
    if (dto.customerId) {
      const existing = await tx.customer.findFirst({ where: { id: dto.customerId, tenantId }, select: { id: true } });
      if (!existing) throw new NotFoundException('Customer not found');
      return existing.id;
    }
    const info = dto.customer!;
    if (info.phone?.trim()) {
      const byPhone = await this.findCustomerByPhone(tx, tenantId, info.phone);
      if (byPhone) return byPhone.id;
    }
    const email = info.email?.trim().toLowerCase() || undefined;
    if (email) {
      const byEmail = await tx.customer.findFirst({ where: { tenantId, email }, select: { id: true } });
      if (byEmail) return byEmail.id;
    }
    const created = await tx.customer.create({
      data: {
        tenantId,
        firstName: info.firstName.trim(),
        lastName: info.lastName?.trim() || null,
        phone: info.phone?.trim() || null,
        email: email ?? null,
        notes: info.notes?.trim() || null,
      },
      select: { id: true },
    });
    return created.id;
  }

  private async assertStaff(tenantId: string, staffId: string, branchId: string) { const staff = await this.db.staffProfile.findFirst({ where: { id: staffId, tenantId, branchId, active: true } }); if (!staff) throw new NotFoundException('Staff profile not found'); }
  private async assertReferences(tenantId: string, branchId: string, customerId: string, staffId?: string | null) { if (!(await this.db.branch.findFirst({ where: { id: branchId, tenantId } }))) throw new NotFoundException('Branch not found'); if (!(await this.db.customer.findFirst({ where: { id: customerId, tenantId } }))) throw new NotFoundException('Customer not found'); if (staffId) await this.assertStaff(tenantId, staffId, branchId); }
  private async assertNoConflict(tx: Prisma.TransactionClient, tenantId: string, staffId: string, startsAt: Date, endsAt: Date, excludeId?: string) { const conflict = await tx.appointment.findFirst({ where: { tenantId, staffProfileId: staffId, status: activeStatuses, startsAt: { lt: endsAt }, endsAt: { gt: startsAt }, ...(excludeId ? { id: { not: excludeId } } : {}) } }); if (conflict) throw new ConflictException('Stylist already has an appointment in this time range'); const timeOff = await tx.staffTimeOff.findFirst({ where: { tenantId, staffId, startsAt: { lt: endsAt }, endsAt: { gt: startsAt } } }); if (timeOff) throw new ConflictException('Stylist is unavailable during this time'); }
  private resolveAppointmentServiceIds(serviceIds?: string[], serviceId?: string, currentServiceIds: string[] = [], currentServiceId?: string | null) {
    const ids = serviceIds ?? (serviceId ? [serviceId] : currentServiceIds.length ? currentServiceIds : currentServiceId ? [currentServiceId] : []);
    if (!ids.length) throw new BadRequestException('Select at least one service');
    if (new Set(ids).size !== ids.length) throw new BadRequestException('Select each service only once');
    return ids;
  }
  private async loadAppointmentServices(tenantId: string, serviceIds: string[]) {
    const services = await this.db.catalogItem.findMany({ where: { id: { in: serviceIds }, tenantId, type: CatalogItemType.SERVICE, active: true } });
    const servicesById = new Map(services.map((service) => [service.id, service]));
    let durationMinutes = 0;
    for (const id of serviceIds) {
      const service = servicesById.get(id);
      if (!service || service.durationMinutes === null) throw new ConflictException('One or more services are unavailable or have no duration');
      durationMinutes += service.durationMinutes;
    }
    return { durationMinutes };
  }
}
