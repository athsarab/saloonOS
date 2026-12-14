import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Lock, Plus, UserCheck, UserPlus } from 'lucide-react-native';
import { AppBottomSheet } from '../../src/components/AppBottomSheet';
import { AppButton } from '../../src/components/AppButton';
import { AppCard } from '../../src/components/AppCard';
import { AppDialog } from '../../src/components/AppDialog';
import { AppHeader } from '../../src/components/AppHeader';
import { AppSearchBar } from '../../src/components/AppSearchBar';
import { AppStatusBadge } from '../../src/components/AppStatusBadge';
import { AppEmptyState, AppErrorState, AppInlineError, AppLoadingState } from '../../src/components/AppStates';
import { AppTextField } from '../../src/components/AppTextField';
import { useToast } from '../../src/components/AppToast';
import { GlassSurface } from '../../src/components/GlassSurface';
import { Screen } from '../../src/components/ui';
import { useBranches } from '../../src/lib/checkout-api';
import { emailPattern, friendlyError } from '../../src/lib/errors';
import { feedback } from '../../src/lib/feedback';
import { appointmentStatus, formatDateTime, fullName } from '../../src/lib/format';
import { usePermissions } from '../../src/lib/permissions';
import { Appointment, AppointmentInput, appointmentServiceNames, useAppointment, useAppointments, useCreateAppointment, useCustomerList, useCustomerLookup, useSalonServices, useSalonStaff, useUpdateAppointment } from '../../src/lib/salon-api';
import { useTheme } from '../../src/theme/ThemeProvider';
import { iconSize, layout, radius, spacing, type } from '../../src/theme/tokens';

const dateKey = (date: Date) => {
  const copy = new Date(date);
  copy.setHours(12, 0, 0, 0);
  return copy.toISOString().slice(0, 10);
};
const parseDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
};
const localStart = (date: string, time: string) => {
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes).toISOString();
};

export default function AppointmentsScreen() {
  const { colors } = useTheme();
  const { can } = usePermissions();
  const [date, setDate] = useState(dateKey(new Date()));
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [selectedId, setSelectedId] = useState<string>();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [formGeneration, setFormGeneration] = useState(0);
  const appointments = useAppointments(parseDate(date), { status });
  const filtered = (appointments.data?.items ?? []).filter((item) => `${fullName(item.customer)} ${appointmentServiceNames(item)} ${item.staffProfile?.user?.displayName ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()));
  const hasFilters = Boolean(search.trim() || status);
  const selected = useAppointment(selectedId);
  const moveDate = (days: number) => { const next = parseDate(date); next.setDate(next.getDate() + days); setDate(dateKey(next)); };
  const label = parseDate(date).toLocaleDateString('en-LK', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <Screen>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshing={appointments.isRefetching}
          onRefresh={() => void appointments.refetch()}
          ListHeaderComponent={
            <View style={styles.header}>
              <AppHeader title="Appointments" description={label} right={can('appointments.write') ? <AppButton label="New" size="sm" fullWidth={false} icon={<Plus color={colors.onPrimary} size={iconSize.sm} />} onPress={() => { setEditing(null); setFormOpen(true); }} /> : undefined} />
              <GlassSurface variant="strong" intensity={42} style={styles.dateBarSurface} contentStyle={styles.dateBar}>
                <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => moveDate(-1)} style={[styles.iconButton, { backgroundColor: colors.surfaceMuted }]}><ChevronLeft color={colors.text} size={iconSize.md} /></Pressable>
                <Text style={[type.bodyStrong, { color: colors.text }]}>{date === dateKey(new Date()) ? 'Today' : label}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Next day" onPress={() => moveDate(1)} style={[styles.iconButton, { backgroundColor: colors.surfaceMuted }]}><ChevronRight color={colors.text} size={iconSize.md} /></Pressable>
              </GlassSurface>
              <AppSearchBar value={search} onChangeText={setSearch} placeholder="Search customer, service or staff" />
              <StatusDropdown value={status} onChange={setStatus} />
              {!appointments.isPending && !appointments.isError ? (
                <GlassSurface variant="regular" intensity={34} elevated={false} style={styles.daySummarySurface} contentStyle={styles.daySummary}>
                  <View style={[styles.daySummaryIcon, { backgroundColor: colors.primarySoft }]}><CalendarDays color={colors.primary} size={iconSize.md} /></View>
                  <View style={styles.daySummaryCopy}>
                    <Text style={[type.bodyStrong, { color: colors.text }]}>Daily schedule</Text>
                    <Text style={[type.caption, { color: colors.textMuted }]}>
                      {filtered.length} {filtered.length === 1 ? 'appointment' : 'appointments'} shown · {filtered.filter((item) => item.status === 'COMPLETED').length} completed
                    </Text>
                  </View>
                </GlassSurface>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            appointments.isPending ? <AppLoadingState label="Loading appointments…" /> :
              appointments.isError ? <AppErrorState title="Couldn’t load appointments" message={friendlyError(appointments.error, { fallback: feedback.appointment.loadFailed })} onRetry={() => void appointments.refetch()} retrying={appointments.isFetching} /> :
                <AppEmptyState icon={<CalendarDays color={colors.textSubtle} size={iconSize.lg} />} title={hasFilters ? 'No matching appointments' : 'No appointments scheduled for this day.'} description={hasFilters ? 'Try another search or filter' : ''} action={can('appointments.write') ? <AppButton label="Create appointment" fullWidth={false} onPress={() => { setEditing(null); setFormOpen(true); }} /> : undefined} />
          }
          renderItem={({ item, index }) => (
            <AppCard
              padded={false}
              style={index > 0 ? styles.cardGap : undefined}
              accessibilityLabel={`View appointment for ${fullName(item.customer)}`}
              onPress={() => setSelectedId(item.id)}
            >
              <View style={styles.row}>
                <View style={styles.copy}><Text style={[type.bodyStrong, { color: colors.text }]}>{new Date(item.startsAt).toLocaleTimeString('en-LK', { hour: 'numeric', minute: '2-digit' })} · {fullName(item.customer)}</Text><Text style={[type.caption, { color: colors.textMuted }]}>{appointmentServiceNames(item)}{item.staffProfile?.user?.displayName ? ` · ${item.staffProfile.user.displayName}` : ''}</Text></View>
                <AppStatusBadge label={appointmentStatus[item.status]?.label ?? item.status} tone={appointmentStatus[item.status]?.tone ?? 'neutral'} />
              </View>
            </AppCard>
          )}
        />
      </SafeAreaView>
      <AppointmentDetail appointment={selected.data} visible={!!selectedId} canEdit={can('appointments.write')} loading={selected.isPending} onClose={() => setSelectedId(undefined)} onEdit={(item) => { setSelectedId(undefined); setEditing(item); setFormOpen(true); }} />
      <AppointmentForm key={`${editing?.id ?? 'new'}-${formGeneration}`} visible={formOpen} appointment={editing} onClose={() => { setFormOpen(false); setEditing(null); }} onSaved={() => setFormGeneration((generation) => generation + 1)} />
    </Screen>
  );
}

function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.chip, { backgroundColor: selected ? colors.primarySoft : colors.surfaceMuted, borderColor: selected ? colors.primary : colors.border }]}><Text style={[type.caption, { color: selected ? colors.primary : colors.text }]}>{label}</Text></Pressable>;
}

function StatusDropdown({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const options = ['', 'BOOKED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];
  const selectedLabel = value ? appointmentStatus[value]?.label ?? value : 'All statuses';
  return <View style={styles.dropdownGroup}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((current) => !current)} style={[styles.dropdownTrigger, { backgroundColor: colors.surface, borderColor: open ? colors.focus : colors.borderStrong }]}>
      <View style={styles.dropdownCopy}><Text style={[type.caption, { color: colors.textMuted }]}>Status</Text><Text style={[type.bodyStrong, { color: colors.text }]}>{selectedLabel}</Text></View>
      <ChevronDown color={colors.textMuted} size={iconSize.md} style={open ? styles.chevronOpen : undefined} />
    </Pressable>
    {open ? <View style={[styles.dropdownMenu, { backgroundColor: colors.surfaceRaised, borderColor: colors.border, shadowColor: colors.text }]}>
      {options.map((option) => <Pressable key={option || 'all'} accessibilityRole="menuitem" onPress={() => { onChange(option); setOpen(false); }} style={[styles.dropdownOption, { backgroundColor: value === option ? colors.primarySoft : 'transparent' }]}>
        <Text style={[type.body, { color: colors.text }]}>{option ? appointmentStatus[option]?.label ?? option : 'All statuses'}</Text>
        {value === option ? <Check color={colors.primary} size={iconSize.md} /> : null}
      </Pressable>)}
    </View> : null}
  </View>;
}

function AppointmentDetail({ appointment, visible, canEdit, loading, onClose, onEdit }: { appointment?: Appointment & { branch?: { name: string; timezone: string }; notes?: string | null }; visible: boolean; canEdit: boolean; loading: boolean; onClose: () => void; onEdit: (item: Appointment) => void }) {
  const { colors } = useTheme();
  const toast = useToast();
  const update = useUpdateAppointment();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const cancel = async () => {
    if (!appointment) return;
    setCancelError('');
    try {
      await update.mutateAsync({ id: appointment.id, status: 'CANCELLED' });
      setConfirmCancel(false);
      toast.show('Appointment cancelled successfully.');
      onClose();
    } catch (reason) {
      setCancelError(friendlyError(reason, { fallback: feedback.appointment.saveFailed }));
    }
  };
  return <><AppBottomSheet visible={visible} title="Appointment details" onClose={onClose} locked={update.isPending}>
    {loading ? <AppLoadingState label="Loading appointment…" /> : appointment ? <View style={styles.sheetContent}>
      <AppInlineError message={cancelError} />
      <AppStatusBadge label={appointmentStatus[appointment.status]?.label ?? appointment.status} tone={appointmentStatus[appointment.status]?.tone ?? 'neutral'} />
      <Text style={[type.heading, { color: colors.text }]}>{fullName(appointment.customer)}</Text>
      <Text style={[type.body, { color: colors.textMuted }]}>{appointmentServiceNames(appointment)} · {formatDateTime(appointment.startsAt, appointment.branch?.timezone)}</Text>
      <Text style={[type.body, { color: colors.textMuted }]}>{appointment.staffProfile?.user?.displayName ?? 'Any available staff'}{appointment.branch?.name ? ` · ${appointment.branch.name}` : ''}</Text>
      {appointment.notes ? <Text style={[type.body, { color: colors.text }]}>{appointment.notes}</Text> : null}
      {canEdit && !['CANCELLED', 'COMPLETED', 'NO_SHOW'].includes(appointment.status) ? <><AppButton label="Edit or reschedule" onPress={() => onEdit(appointment)} /><AppButton label="Cancel appointment" variant="danger" onPress={() => setConfirmCancel(true)} /></> : null}
    </View> : null}
  </AppBottomSheet><AppDialog visible={confirmCancel} title="Cancel this appointment?" message="This action may not be reversible." confirmLabel="Cancel appointment" tone="danger" loading={update.isPending} onConfirm={() => void cancel()} onCancel={() => setConfirmCancel(false)} /></>;
}

type SelectionOption = { id: string; label: string };

function SelectionDropdown({ label, value, placeholder, options, onChange, clearable = false }: { label: string; value?: string; placeholder: string; options: SelectionOption[]; onChange: (value: string) => void; clearable?: boolean }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return <View style={styles.fieldGroup}>
    <Text numberOfLines={1} style={[type.label, styles.fieldLabel, { color: colors.text }]}>{label}</Text>
    <View style={[styles.dropdownControl, open && styles.dropdownControlOpen]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((current) => !current)} style={[styles.dropdownTrigger, { backgroundColor: colors.input, borderColor: open ? colors.focus : colors.borderStrong }]}>
        <Text numberOfLines={1} style={[type.body, styles.optionLabel, { color: value ? colors.text : colors.inputPlaceholder }]}>{value ?? placeholder}</Text>
        <ChevronDown color={colors.textMuted} size={iconSize.md} style={open ? styles.chevronOpen : undefined} />
      </Pressable>
      {open ? <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={[styles.dropdownMenu, { backgroundColor: colors.surfaceRaised, borderColor: colors.border, shadowColor: colors.text }]}>
        {clearable ? <Pressable onPress={() => { onChange(''); setOpen(false); }} style={[styles.dropdownOption, { backgroundColor: !value ? colors.primarySoft : 'transparent' }]}><Text style={[type.body, { color: colors.textMuted }]}>Any available staff</Text>{!value ? <Check color={colors.primary} size={iconSize.md} /> : null}</Pressable> : null}
        {options.map((option) => <Pressable key={option.id} onPress={() => { onChange(option.id); setOpen(false); }} style={[styles.dropdownOption, { backgroundColor: value === option.label ? colors.primarySoft : 'transparent' }]}><Text numberOfLines={1} style={[type.body, styles.optionLabel, { color: colors.text }]}>{option.label}</Text>{value === option.label ? <Check color={colors.primary} size={iconSize.md} /> : null}</Pressable>)}
        {!options.length ? <Text style={[type.caption, styles.emptyOption, { color: colors.textMuted }]}>No options available</Text> : null}
      </ScrollView> : null}
    </View>
  </View>;
}

function PickerField({ label, value, icon, error, onPress }: { label: string; value: string; icon: ReactNode; error?: string; onPress: () => void }) {
  const { colors } = useTheme();
  return <View style={styles.fieldGroup}>
    <Text numberOfLines={1} style={[type.label, styles.fieldLabel, { color: colors.text }]}>{label}<Text style={{ color: colors.danger }}> *</Text></Text>
    <View style={styles.inlineControl}>
      <Pressable accessibilityRole="button" onPress={onPress} style={[styles.pickerField, { backgroundColor: colors.input, borderColor: error ? colors.danger : colors.borderStrong }]}>
        {icon}<Text style={[type.body, styles.optionLabel, { color: error ? colors.danger : colors.text }]}>{value}</Text><ChevronDown color={colors.textMuted} size={iconSize.md} />
      </Pressable>
      {error ? <Text style={[type.caption, styles.fieldError, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  </View>;
}

const timeOptions = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'];

function DateTimePickerModal({ type: pickerType, value, bookedSlots = {}, onClose, onChange }: { type: 'date' | 'time' | null; value: string; bookedSlots?: Record<string, string>; onClose: () => void; onChange: (value: string) => void }) {
  const { colors } = useTheme();
  const [draft, setDraft] = useState(value);
  const isDate = pickerType === 'date';
  const date = isDate ? parseDate(draft) : new Date();
  const shiftDate = (days: number) => { const next = new Date(date); next.setDate(next.getDate() + days); setDraft(dateKey(next)); };
  return <Modal visible={pickerType !== null} transparent animationType="fade" onRequestClose={onClose}>
    <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
      <View style={[styles.pickerModal, { backgroundColor: colors.surfaceRaised }]}>
        <View style={styles.modalHeader}><View><Text style={[type.heading, { color: colors.text }]}>{isDate ? 'Choose date' : 'Choose start time'}</Text><Text style={[type.caption, { color: colors.textMuted }]}>{isDate ? 'Select the appointment day' : 'Booked slots are locked and cannot be selected'}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Close picker" onPress={onClose} style={styles.modalClose}><Text style={[type.heading, { color: colors.textMuted }]}>×</Text></Pressable></View>
        {isDate ? <View style={styles.datePickerBody}>
          <View style={styles.dateNav}><Pressable onPress={() => shiftDate(-1)} style={styles.dateNavButton}><ChevronLeft color={colors.text} size={iconSize.md} /></Pressable><Text style={[type.bodyStrong, { color: colors.text }]}>{date.toLocaleDateString('en-LK', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</Text><Pressable onPress={() => shiftDate(1)} style={styles.dateNavButton}><ChevronRight color={colors.text} size={iconSize.md} /></Pressable></View>
          <Pressable onPress={() => setDraft(dateKey(new Date()))} style={[styles.todayButton, { backgroundColor: colors.primarySoft }]}><Text style={[type.bodyStrong, { color: colors.primary }]}>Today</Text></Pressable>
        </View> : <>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]} /><Text style={[type.caption, { color: colors.textMuted }]}>Available</Text></View>
            <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]} /><Text style={[type.caption, { color: colors.danger }]}>Booked (locked)</Text></View>
          </View>
          <View style={styles.timeGrid}>{timeOptions.map((option) => {
            const bookedLabel = bookedSlots[option];
            const isBooked = Boolean(bookedLabel);
            const isSelected = draft === option && !isBooked;
            return <Pressable
              key={option}
              disabled={isBooked}
              accessibilityState={{ disabled: isBooked, selected: isSelected }}
              accessibilityLabel={isBooked ? `${option}, already booked` : option}
              onPress={() => onChange(option)}
              style={[
                styles.timeOption,
                {
                  backgroundColor: isBooked ? colors.dangerSoft : isSelected ? colors.primary : colors.surfaceMuted,
                  borderColor: isBooked ? colors.danger : isSelected ? colors.primary : colors.border,
                  opacity: isBooked ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[type.bodyStrong, isBooked && styles.bookedTimeText, { color: isBooked ? colors.danger : isSelected ? colors.onPrimary : colors.text }]}>{option}</Text>
              {isBooked ? <View style={styles.bookedTag}><Lock color={colors.danger} size={11} /><Text style={[type.caption, { color: colors.danger, fontSize: 10 }]}>{bookedLabel}</Text></View> : null}
            </Pressable>;
          })}</View>
        </>}
        {isDate ? <AppButton label="Use this date" onPress={() => onChange(draft)} /> : null}
      </View>
    </View>
  </Modal>;
}

function useDebounced<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

function AppointmentForm({ visible, appointment, onClose, onSaved }: { visible: boolean; appointment: Appointment | null; onClose: () => void; onSaved: () => void }) {
  const { colors } = useTheme();
  const toast = useToast();
  const branches = useBranches(), customers = useCustomerList(''), services = useSalonServices(), staff = useSalonStaff();
  const create = useCreateAppointment(), update = useUpdateAppointment();
  const [branchId, setBranchId] = useState(appointment?.branchId ?? ''), [customerId, setCustomerId] = useState(appointment?.customerId ?? ''), [serviceIds, setServiceIds] = useState<string[]>(appointment?.appointmentServices?.map((item) => item.service.id) ?? (appointment?.serviceId ? [appointment.serviceId] : [])), [staffId, setStaffId] = useState(appointment?.staffProfileId ?? ''), [date, setDate] = useState(appointment ? dateKey(new Date(appointment.startsAt)) : dateKey(new Date())), [time, setTime] = useState(appointment ? new Date(appointment.startsAt).toTimeString().slice(0, 5) : '09:00'), [notes, setNotes] = useState(appointment?.notes ?? ''), [error, setError] = useState(''), [picker, setPicker] = useState<'date' | 'time' | null>(null);
  const [phone, setPhone] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const debouncedPhone = useDebounced(phone.trim());
  const lookup = useCustomerLookup(debouncedPhone);
  const dayAppointments = useAppointments(parseDate(date));
  const isEdit = !!appointment;

  const phoneDigitsCount = phone.replace(/\D/g, '').length;
  const matchedCustomer = !isEdit && customerId
    ? customers.data?.items.find((item) => item.id === customerId) ?? (lookup.data?.found ? lookup.data.customer : null)
    : (!isEdit && phoneDigitsCount >= 7 && lookup.data?.found ? lookup.data.customer : null);
  const effectiveCustomerId = isEdit ? appointment.customerId : (customerId || (phoneDigitsCount >= 7 && lookup.data?.found ? lookup.data.customer?.id ?? '' : ''));
  const isNewClient = !isEdit && !effectiveCustomerId;

  const durationMinutes = serviceIds.reduce((total, id) => {
    const catalogDuration = services.data?.items.find((item) => item.id === id)?.durationMinutes;
    const appointmentDuration = appointment?.appointmentServices?.find((item) => item.service.id === id)?.service.durationMinutes;
    const legacyDuration = appointment?.serviceId === id ? appointment.service?.durationMinutes : undefined;
    return total + (catalogDuration ?? appointmentDuration ?? legacyDuration ?? 30);
  }, 0);
  const durationMs = durationMinutes * 60000;
  const branchStaff = useMemo(
    () => (staff.data ?? []).filter((item) => item.active && (!branchId || item.branchId === branchId)),
    [staff.data, branchId],
  );

  const bookedSlots = useMemo(() => {
    const map: Record<string, string> = {};
    const activeDay = (dayAppointments.data?.items ?? []).filter(
      (item) =>
        item.status !== 'CANCELLED' &&
        item.status !== 'NO_SHOW' &&
        (!branchId || item.branchId === branchId) &&
        (!appointment || item.id !== appointment.id),
    );
    for (const option of timeOptions) {
      const slotStart = new Date(localStart(date, option)).getTime();
      const slotEnd = slotStart + durationMs;
      const overlapping = activeDay.filter(
        (item) => new Date(item.startsAt).getTime() < slotEnd && new Date(item.endsAt).getTime() > slotStart,
      );
      if (!overlapping.length) continue;
      if (staffId) {
        if (overlapping.some((item) => item.staffProfileId === staffId)) {
          map[option] = 'Booked';
        }
      } else if (branchStaff.length > 0) {
        const busyStaff = new Set(overlapping.map((item) => item.staffProfileId).filter(Boolean));
        const unassignedCount = overlapping.filter((item) => !item.staffProfileId).length;
        if (busyStaff.size + unassignedCount >= branchStaff.length) {
          map[option] = 'Booked';
        }
      } else {
        map[option] = 'Booked';
      }
    }
    return map;
  }, [dayAppointments.data?.items, branchId, appointment, date, durationMs, staffId, branchStaff.length]);

  const timeBookedWarning = bookedSlots[time] ? 'Already booked — choose another time' : undefined;

  const submit = async () => {
    setError('');
    if (!branchId || !serviceIds.length || !date || !time) { setError('Please select a branch, at least one service, date and time before continuing.'); return; }
    if (bookedSlots[time]) { setError('This time slot is already booked. Please choose an available time.'); return; }
    if (!isEdit && !effectiveCustomerId) {
      if (phone.trim() && !/^\+?[\d\s-]{7,20}$/.test(phone.trim())) { setError('Enter a valid mobile number (7–20 digits).'); return; }
      if (!firstName.trim()) { setError('Enter the customer’s first name or select an existing client.'); return; }
      if (email.trim() && !emailPattern.test(email.trim())) { setError('Enter a valid email address.'); return; }
    }
    try {
      const payload: AppointmentInput = {
        branchId,
        ...(effectiveCustomerId ? { customerId: effectiveCustomerId } : {
          customer: {
            firstName: firstName.trim(),
            ...(lastName.trim() ? { lastName: lastName.trim() } : {}),
            ...(phone.trim() ? { phone: phone.trim() } : {}),
            ...(email.trim() ? { email: email.trim().toLowerCase() } : {}),
          },
        }),
        serviceIds,
        staffProfileId: staffId || undefined,
        startsAt: localStart(date, time),
        notes: notes.trim() || undefined,
      };
      if (appointment) await update.mutateAsync({ ...payload, id: appointment.id }); else await create.mutateAsync(payload);
      onSaved();
      toast.show(appointment ? 'Appointment updated successfully.' : isNewClient ? 'New client saved & appointment booked.' : 'Appointment booked successfully.');
      onClose();
    } catch (reason) { setError(friendlyError(reason, { fallback: feedback.appointment.saveFailed, byStatus: { 409: feedback.appointment.conflict } })); }
  };
  const open = visible;
  if (!open) return null;
  return <AppBottomSheet visible title={isEdit ? 'Edit appointment' : 'Create appointment'} onClose={onClose} locked={create.isPending || update.isPending}>
    <AppInlineError message={error} />
    <SelectionDropdown label="Branch" value={branches.data?.find((item) => item.id === branchId)?.name} placeholder="Select a branch" options={(branches.data ?? []).map((item) => ({ id: item.id, label: item.name }))} onChange={setBranchId} />
    {!isEdit ? (
      <View style={styles.customerSection}>
        <AppTextField
          label="Customer mobile number"
          placeholder="e.g. 077 123 4567"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          maxLength={32}
          value={phone}
          onChangeText={(val) => {
            setPhone(val);
            if (customerId) setCustomerId('');
          }}
        />
        {phoneDigitsCount >= 7 && lookup.isFetching ? (
          <Text style={[type.caption, { color: colors.textMuted }]}>Checking mobile number…</Text>
        ) : matchedCustomer ? (
          <View style={[styles.clientCard, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
            <View style={styles.clientCardHeader}>
              <UserCheck color={colors.primary} size={iconSize.md} />
              <View style={styles.clientCardCopy}>
                <Text style={[type.bodyStrong, { color: colors.text }]}>{fullName(matchedCustomer)}</Text>
                <Text style={[type.caption, { color: colors.textMuted }]}>
                  Returning client{matchedCustomer.phone ? ` · ${matchedCustomer.phone}` : ''}
                </Text>
              </View>
              <Pressable onPress={() => { setCustomerId(''); setPhone(''); }} style={styles.clearClientButton}>
                <Text style={[type.caption, { color: colors.primary }]}>Change</Text>
              </Pressable>
            </View>
            <View style={styles.clientStatsRow}>
              <View style={[styles.statPill, { backgroundColor: colors.surface }]}>
                <Text style={[type.caption, { color: colors.text }]}>
                  {matchedCustomer._count?.appointments ?? 0} {(matchedCustomer._count?.appointments ?? 0) === 1 ? 'visit' : 'visits'}
                </Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: colors.surface }]}>
                <Text style={[type.caption, { color: colors.primary }]}>
                  {matchedCustomer.loyaltyPoints ?? 0} loyalty pts
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <>
            <View style={[styles.newClientBanner, { backgroundColor: colors.infoSoft, borderColor: colors.info }]}>
              <UserPlus color={colors.info} size={iconSize.sm} />
              <Text style={[type.caption, { color: colors.info, flex: 1 }]}>
                {phoneDigitsCount >= 7 && lookup.isSuccess ? 'New mobile number — client will be saved when booking' : 'Enter a mobile number to track returning clients, or add a new client below'}
              </Text>
            </View>
            <AppTextField label="First name" required placeholder="e.g. Nadeesha" autoCapitalize="words" maxLength={80} value={firstName} onChangeText={setFirstName} />
            <AppTextField label="Last name (optional)" placeholder="e.g. Fernando" autoCapitalize="words" maxLength={80} value={lastName} onChangeText={setLastName} />
            <AppTextField label="Email (optional)" placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" maxLength={320} value={email} onChangeText={setEmail} />

          </>
        )}
      </View>
    ) : null}
    <Text style={[type.label, { color: colors.text }]}>Services (select all that apply)</Text><View style={styles.wrap}>{services.data?.items.map((item) => <FilterChip key={item.id} label={`${item.name} · ${item.durationMinutes ?? '?'} min`} selected={serviceIds.includes(item.id)} onPress={() => setServiceIds((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id])} />)}</View>
    <Text style={[type.caption, { color: colors.textMuted }]}>{serviceIds.length ? `${serviceIds.length} ${serviceIds.length === 1 ? 'service' : 'services'} · ${durationMinutes} min total · Ends at ${new Date(new Date(localStart(date, time)).getTime() + durationMs).toLocaleTimeString('en-LK', { hour: 'numeric', minute: '2-digit' })}` : 'Select one or more services to calculate the appointment length.'}</Text>
    <SelectionDropdown label="Staff (optional)" value={staff.data?.find((item) => item.id === staffId)?.user.displayName} placeholder="Any available staff" options={(staff.data?.filter((item) => !branchId || item.branchId === branchId) ?? []).map((item) => ({ id: item.id, label: item.user.displayName }))} clearable onChange={setStaffId} />
    <PickerField label="Date" value={date} icon={<CalendarDays color={colors.primary} size={iconSize.md} />} onPress={() => setPicker('date')} />
    <PickerField label="Start time" value={time} icon={<Clock3 color={timeBookedWarning ? colors.danger : colors.primary} size={iconSize.md} />} error={timeBookedWarning} onPress={() => setPicker('time')} />
    <AppTextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline maxLength={500} />
    <AppButton label={isEdit ? 'Save changes' : isNewClient ? 'Save client & book' : 'Book appointment'} loading={create.isPending || update.isPending} onPress={() => void submit()} />
    {picker ? <DateTimePickerModal key={picker} type={picker} value={picker === 'date' ? date : time} bookedSlots={bookedSlots} onClose={() => setPicker(null)} onChange={(value) => { if (picker === 'date') setDate(value); else setTime(value); setPicker(null); }} /> : null}
  </AppBottomSheet>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 }, content: { gap: spacing.md, padding: spacing.lg, paddingBottom: layout.screenBottomInset }, header: { gap: spacing.md }, dateBarSurface: { borderRadius: radius.pill }, dateBar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', padding: spacing.xs }, iconButton: { alignItems: 'center', borderRadius: 20, height: 40, justifyContent: 'center', width: 40 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }, chip: { alignItems: 'center', borderRadius: radius.pill, borderWidth: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: spacing.md }, cardGap: { marginTop: spacing.sm }, row: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, minHeight: 72, padding: spacing.lg }, copy: { flex: 1, gap: spacing.xs }, sheetContent: { gap: spacing.md },
  daySummarySurface: { borderRadius: radius.lg },
  daySummary: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, minHeight: 68, padding: spacing.md },
  daySummaryIcon: { alignItems: 'center', borderRadius: radius.md, height: 40, justifyContent: 'center', width: 40 },
  daySummaryCopy: { flex: 1, gap: spacing.xxs },
  dropdownGroup: { gap: spacing.xs, zIndex: 2 },
  fieldGroup: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, minHeight: 54, zIndex: 2 },
  fieldLabel: { flexShrink: 0, width: 112 },
  inlineControl: { flex: 1 },
  dropdownControl: { flex: 1, position: 'relative' },
  dropdownControlOpen: { zIndex: 10 },
  dropdownTrigger: { alignItems: 'center', borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 54, paddingHorizontal: spacing.md },
  dropdownCopy: { flex: 1, gap: spacing.xxs },
  chevronOpen: { transform: [{ rotate: '180deg' }] },
  dropdownMenu: { borderRadius: radius.md, borderWidth: 1, elevation: 4, marginTop: spacing.xs, maxHeight: 224, overflow: 'hidden', shadowOpacity: 0.12, shadowRadius: 10 },
  dropdownOption: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, minHeight: 48, paddingHorizontal: spacing.md },
  optionLabel: { flex: 1 },
  emptyOption: { padding: spacing.md },
  pickerField: { alignItems: 'center', borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', gap: spacing.sm, minHeight: 54, paddingHorizontal: spacing.md },
  modalBackdrop: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: spacing.xl },
  pickerModal: { borderRadius: radius.xl, gap: spacing.lg, maxWidth: 420, padding: spacing.xl, width: '100%' },
  modalHeader: { alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-between' },
  datePickerBody: { alignItems: 'center', gap: spacing.lg },
  dateNav: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  dateNavButton: { alignItems: 'center', height: 44, justifyContent: 'center', width: 44 },
  modalClose: { alignItems: 'center', height: 44, justifyContent: 'center', width: 44 },
  todayButton: { alignItems: 'center', borderRadius: radius.pill, justifyContent: 'center', minHeight: 44, paddingHorizontal: spacing.lg },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  timeOption: { alignItems: 'center', borderRadius: radius.md, borderWidth: 1, minWidth: '30%', paddingVertical: spacing.sm, paddingHorizontal: spacing.xs, gap: 2 },
  bookedTimeText: { textDecorationLine: 'line-through' },
  bookedTag: { alignItems: 'center', flexDirection: 'row', gap: 3 },
  legendRow: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  legendDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1 },
  fieldError: { marginTop: spacing.xs },
  customerSection: { gap: spacing.sm },
  clientCard: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md, gap: spacing.sm },
  clientCardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  clientCardCopy: { flex: 1, gap: 2 },
  clearClientButton: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  clientStatsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  statPill: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  newClientBanner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.md, borderWidth: 1, padding: spacing.sm },
});
