import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BellRing, MapPin, Package, Pencil, Scissors } from 'lucide-react-native';
import { AppBottomSheet } from '../../src/components/AppBottomSheet';
import { AppButton } from '../../src/components/AppButton';
import { AppCard } from '../../src/components/AppCard';
import { AppDialog } from '../../src/components/AppDialog';
import { AppHeader } from '../../src/components/AppHeader';
import { AppListIcon, AppListItem } from '../../src/components/AppListItem';
import { AppSectionHeader } from '../../src/components/AppSectionHeader';
import { AppEmptyState, AppErrorState, AppInlineError, AppLoadingState } from '../../src/components/AppStates';
import { AppStatusBadge } from '../../src/components/AppStatusBadge';
import { AppTextField } from '../../src/components/AppTextField';
import { useToast } from '../../src/components/AppToast';
import { Screen } from '../../src/components/ui';
import { CatalogItem, NewCatalogItem, useCatalog, useCreateCatalogItem } from '../../src/lib/checkout-api';
import { friendlyError } from '../../src/lib/errors';
import { lkr } from '../../src/lib/money';
import { roleLabel, usePermissions } from '../../src/lib/permissions';
import { BusinessProfile, NewBranch, NewSalonService, NewStaffMember, SalonStaff, useBusinessProfile, useCreateBranch, useCreateSalonService, useCreateStaffMember, useDeleteBranch, useDeleteCatalogItem, useDeleteStaffMember, useSalonStaff, useUpdateBranch, useUpdateBusinessProfile, useUpdateCatalogItem, useUpdateStaffMember } from '../../src/lib/salon-api';
import { useTheme } from '../../src/theme/ThemeProvider';
import { iconSize, layout, radius, spacing, type as typeStyles } from '../../src/theme/tokens';

export default function BusinessSettingsScreen() {
  const { colors } = useTheme();
  const { role, can } = usePermissions();
  const profile = useBusinessProfile();
  const catalog = useCatalog('');
  const create = useCreateBranch();
  const updateBranch = useUpdateBranch();
  const deleteBranch = useDeleteBranch();
  const createItem = useCreateCatalogItem();
  const createService = useCreateSalonService();
  const updateCatalogItem = useUpdateCatalogItem();
  const deleteCatalogItem = useDeleteCatalogItem();
  const createStaff = useCreateStaffMember();
  const updateStaff = useUpdateStaffMember();
  const deleteStaff = useDeleteStaffMember();
  const updateProfile = useUpdateBusinessProfile();
  const staff = useSalonStaff();
  const [branchFormOpen, setBranchFormOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BusinessProfile['branches'][number] | null>(null);
  const [catalogFormOpen, setCatalogFormOpen] = useState(false);
  const [editingCatalog, setEditingCatalog] = useState<CatalogItem | null>(null);
  const [staffFormOpen, setStaffFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<SalonStaff | null>(null);
  const [catalogType, setCatalogType] = useState<'SERVICE' | 'PRODUCT'>('SERVICE');
  const business = profile.data;

  return (
    <Screen>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={profile.isRefetching} onRefresh={() => void profile.refetch()} colors={[colors.primary]} tintColor={colors.primary} />}
        >
          <AppHeader back title="Business settings" description="Details your team and receipts use." />
          {profile.isPending ? <AppLoadingState label="Loading business details…" /> : profile.isError ? (
            <AppErrorState title="Couldn’t load business details" message={friendlyError(profile.error, { fallback: 'Please try again.' })} onRetry={() => void profile.refetch()} retrying={profile.isFetching} />
          ) : business ? (
            <>
              <AppCard style={styles.businessCard}>
                <View style={styles.row}>
                  <Text style={[typeStyles.caption, { color: colors.textMuted }]}>Business name</Text>
                  {role ? <AppStatusBadge label={`You: ${roleLabel[role]}`} tone="accent" /> : null}
                </View>
                <Text style={[styles.businessName, { color: colors.text }]}>{business.name}</Text>
                <Text style={[typeStyles.caption, { color: colors.textMuted }]}>Workspace ID: {business.slug}</Text>
              </AppCard>
              <View style={styles.group}>
                <AppSectionHeader title="Customer reminders" />
                <AppCard padded={false}>
                  <AppListItem
                    title="WhatsApp appointment reminder"
                    subtitle="Send an automatic message 30 minutes before a booked appointment. The customer must have an international phone number."
                    leading={<AppListIcon><BellRing color={colors.primary} size={iconSize.md} /></AppListIcon>}
                    trailing={<Switch
                      value={business.whatsappRemindersEnabled}
                      disabled={!can('business.settings.write') || updateProfile.isPending}
                      onValueChange={(value) => updateProfile.mutate({ whatsappRemindersEnabled: value })}
                      trackColor={{ false: colors.borderStrong, true: colors.primarySoft }}
                      thumbColor={business.whatsappRemindersEnabled ? colors.primary : colors.textSubtle}
                      accessibilityLabel="WhatsApp appointment reminders"
                    />}
                  />
                </AppCard>
                {!can('business.settings.write') ? <Text style={[typeStyles.caption, { color: colors.textMuted }]}>Only an owner or manager can change reminder settings.</Text> : null}
              </View>
              <View style={styles.group}>
                <View style={styles.sectionHeader}>
                  <AppSectionHeader title={`Branches (${business.branches.length})`} />
                  {can('business.settings.write') ? <AppButton label="Add branch" size="sm" fullWidth={false} onPress={() => { setEditingBranch(null); setBranchFormOpen(true); }} /> : null}
                </View>
                <AppCard padded={false}>
                  {business.branches.length ? business.branches.map((branch, index) => (
                    <AppListItem
                      key={branch.id}
                      divider={index > 0}
                      title={branch.name}
                      subtitle={[branch.code, branch.address, branch.timezone].filter(Boolean).join(' · ')}
                      leading={<AppListIcon><MapPin color={colors.primary} size={iconSize.md} /></AppListIcon>}
                      trailing={can('business.settings.write') ? <Pencil color={colors.textMuted} size={iconSize.sm} /> : undefined}
                      onPress={can('business.settings.write') ? () => { setEditingBranch(branch); setBranchFormOpen(true); } : undefined}
                    />
                  )) : <AppEmptyState compact title="No branches yet" description="A branch is needed before you can take payments." />}
                </AppCard>
              </View>
              {!can('business.settings.write') ? <Text style={[typeStyles.caption, { color: colors.textMuted }]}>Only an owner or manager can add branches.</Text> : null}
              {can('inventory.write') || can('services.write') ? (
                <View style={styles.group}>
                  <View style={styles.sectionHeader}>
                    <AppSectionHeader title={`Catalog (${catalog.data?.length ?? 0})`} />
                    <View style={styles.headerActions}>
                      {can('services.write') ? <AppButton label="Add service" size="sm" fullWidth={false} onPress={() => { setEditingCatalog(null); setCatalogType('SERVICE'); setCatalogFormOpen(true); }} /> : null}
                      {can('inventory.write') ? <AppButton label="Add product" size="sm" variant="secondary" fullWidth={false} onPress={() => { setEditingCatalog(null); setCatalogType('PRODUCT'); setCatalogFormOpen(true); }} /> : null}
                    </View>
                  </View>
                  <AppCard padded={false}>
                    {catalog.data?.length ? catalog.data.map((item, index) => (
                      <AppListItem
                        key={item.id}
                        divider={index > 0}
                        title={item.name}
                        subtitle={[
                          item.type === 'SERVICE' ? 'Service' : 'Product',
                          item.category,
                          item.type === 'SERVICE' && item.durationMinutes ? `${item.durationMinutes} min` : null,
                          item.type === 'PRODUCT' && item.trackInventory ? `Stock: ${item.stockQuantity}` : null,
                        ].filter(Boolean).join(' · ')}
                        leading={<AppListIcon>{item.type === 'SERVICE' ? <Scissors color={colors.primary} size={iconSize.md} /> : <Package color={colors.primary} size={iconSize.md} />}</AppListIcon>}
                        trailing={
                          <View style={styles.catalogTrailing}>
                            <Text style={[typeStyles.label, { color: colors.primary }]}>{lkr(item.priceLkr)}</Text>
                            <Pencil color={colors.textMuted} size={iconSize.sm} />
                          </View>
                        }
                        onPress={() => { setEditingCatalog(item); setCatalogType(item.type); setCatalogFormOpen(true); }}
                      />
                    )) : (
                      <AppEmptyState compact title="No services or products yet" description="Add services and products here so they appear in POS and appointments." />
                    )}
                  </AppCard>
                </View>
              ) : null}
              {can('staff.write') ? (
                <View style={styles.group}>
                  <View style={styles.sectionHeader}>
                    <AppSectionHeader title={`Staff (${staff.data?.length ?? 0})`} />
                    <AppButton label="Add staff" size="sm" fullWidth={false} onPress={() => { setEditingStaff(null); setStaffFormOpen(true); }} />
                  </View>
                  <AppCard padded={false}>
                    {staff.data?.length ? staff.data.map((member, index) => (
                      <AppListItem
                        key={member.id}
                        divider={index > 0}
                        title={member.user.displayName}
                        subtitle={[member.title, member.user.email].filter(Boolean).join(' · ')}
                        leading={<AppListIcon><MapPin color={colors.primary} size={iconSize.md} /></AppListIcon>}
                        trailing={
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Edit ${member.user.displayName}`}
                            hitSlop={8}
                            onPress={() => { setEditingStaff(member); setStaffFormOpen(true); }}
                            style={[styles.editIconBtn, { backgroundColor: colors.surfaceMuted }]}
                          >
                            <Pencil color={colors.text} size={iconSize.sm} />
                          </Pressable>
                        }
                        onPress={() => router.push({ pathname: '/(app)/staff/[id]', params: { id: member.id } })}
                      />
                    )) : <AppEmptyState compact title="No staff profiles yet" description="Add an active staff member for service appointments and POS." />}
                  </AppCard>
                </View>
              ) : null}
              <Image source={require('../../assets/footer style.png')} resizeMode="stretch" style={styles.footerArt} />
            </>
          ) : null}
        </ScrollView>
      </SafeAreaView>
      <BranchSheet visible={branchFormOpen} branch={editingBranch} onClose={() => { setBranchFormOpen(false); setEditingBranch(null); }} create={create} update={updateBranch} remove={deleteBranch} />
      <CatalogSheet visible={catalogFormOpen} item={editingCatalog} type={catalogType} onClose={() => { setCatalogFormOpen(false); setEditingCatalog(null); }} createItem={createItem} createService={createService} updateItem={updateCatalogItem} removeItem={deleteCatalogItem} />
      <StaffSheet visible={staffFormOpen} staffMember={editingStaff} branches={business?.branches ?? []} onClose={() => { setStaffFormOpen(false); setEditingStaff(null); }} create={createStaff} update={updateStaff} remove={deleteStaff} />
    </Screen>
  );
}

function StaffSheet({ visible, staffMember, branches, onClose, create, update, remove }: { visible: boolean; staffMember: SalonStaff | null; branches: BusinessProfile['branches']; onClose: () => void; create: ReturnType<typeof useCreateStaffMember>; update: ReturnType<typeof useUpdateStaffMember>; remove: ReturnType<typeof useDeleteStaffMember> }) {
  const toast = useToast();
  const isEdit = !!staffMember;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [title, setTitle] = useState('');
  const [branchId, setBranchId] = useState('');
  const [role, setRole] = useState<NewStaffMember['role']>('STYLIST');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { colors } = useTheme();
  const pending = create.isPending || update.isPending || remove.isPending;

  useEffect(() => {
    if (!visible) return;
    setError('');
    setConfirmDelete(false);
    if (staffMember) {
      setName(staffMember.user.displayName);
      setEmail(staffMember.user.email ?? '');
      setPassword('');
      setTitle(staffMember.title ?? '');
      setBranchId(staffMember.branchId);
      setRole('STYLIST');
    } else {
      setName('');
      setEmail('');
      setPassword('');
      setTitle('');
      setBranchId(branches[0]?.id ?? '');
      setRole('STYLIST');
    }
  }, [visible, staffMember, branches]);

  const submit = async () => {
    if (name.trim().length < 2 || !branchId || (!isEdit && (!email.trim() || password.length < 8))) {
      setError(isEdit ? 'Enter a name and choose a branch.' : 'Enter a name, email, password with at least 8 characters, and choose a branch.');
      return;
    }
    setError('');
    try {
      if (staffMember) {
        await update.mutateAsync({ id: staffMember.id, displayName: name.trim(), branchId, title: title.trim(), role });
        toast.show('Staff member updated.');
      } else {
        await create.mutateAsync({ displayName: name.trim(), email: email.trim().toLowerCase(), password, branchId, role, ...(title.trim() ? { title: title.trim() } : {}) });
        toast.show('Staff member created.');
      }
      onClose();
    } catch (reason) {
      setError(friendlyError(reason, { fallback: 'The staff member could not be saved. Please try again.' }));
    }
  };

  const handleDelete = async () => {
    if (!staffMember) return;
    setError('');
    try {
      await remove.mutateAsync(staffMember.id);
      setConfirmDelete(false);
      toast.show('Staff member removed.');
      onClose();
    } catch (reason) {
      setConfirmDelete(false);
      setError(friendlyError(reason, { fallback: 'Could not remove staff member.' }));
    }
  };

  return (
    <>
      <AppBottomSheet visible={visible} title={isEdit ? 'Edit staff member' : 'Add staff member'} onClose={onClose} locked={pending}>
        <AppTextField label="Full name" placeholder="e.g. Amaya Jayasinghe" value={name} onChangeText={setName} autoCapitalize="words" maxLength={120} />
        {!isEdit ? <AppTextField label="Email" placeholder="staff@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={320} /> : null}
        {!isEdit ? <AppTextField label="Temporary password" placeholder="At least 8 characters" value={password} onChangeText={setPassword} secureTextEntry maxLength={128} /> : null}
        <AppTextField label="Job title (optional)" placeholder="e.g. Senior stylist" value={title} onChangeText={setTitle} maxLength={120} />
        <Text style={[typeStyles.label, { color: colors.text }]}>Branch</Text>
        <View style={styles.actions}>{branches.map((branch) => <AppButton key={branch.id} label={branch.name} size="sm" fullWidth={false} variant={branchId === branch.id ? 'primary' : 'secondary'} onPress={() => setBranchId(branch.id)} />)}</View>
        <Text style={[typeStyles.label, { color: colors.text }]}>Role</Text>
        <View style={styles.actions}>
          <AppButton label="Stylist" size="sm" fullWidth={false} variant={role === 'STYLIST' ? 'primary' : 'secondary'} onPress={() => setRole('STYLIST')} />
          <AppButton label="Cashier" size="sm" fullWidth={false} variant={role === 'CASHIER' ? 'primary' : 'secondary'} onPress={() => setRole('CASHIER')} />
        </View>
        <AppInlineError message={error} />
        <AppButton label={isEdit ? 'Save changes' : 'Create staff member'} loading={create.isPending || update.isPending} onPress={() => void submit()} />
        {isEdit ? <AppButton label="Delete staff member" variant="danger" disabled={pending} onPress={() => setConfirmDelete(true)} /> : null}
      </AppBottomSheet>
      <AppDialog
        visible={confirmDelete}
        title="Remove staff member?"
        message="This removes their access. Past appointments and sales records will be preserved."
        confirmLabel="Remove"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}

function CatalogSheet({ visible, item, type, onClose, createItem, createService, updateItem, removeItem }: { visible: boolean; item: CatalogItem | null; type: 'SERVICE' | 'PRODUCT'; onClose: () => void; createItem: ReturnType<typeof useCreateCatalogItem>; createService: ReturnType<typeof useCreateSalonService>; updateItem: ReturnType<typeof useUpdateCatalogItem>; removeItem: ReturnType<typeof useDeleteCatalogItem> }) {
  const toast = useToast();
  const { colors } = useTheme();
  const isEdit = !!item;
  const activeType = item?.type ?? type;
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('30');
  const [stock, setStock] = useState('0');
  const [trackInventory, setTrackInventory] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pending = createItem.isPending || createService.isPending || updateItem.isPending || removeItem.isPending;

  useEffect(() => {
    if (!visible) return;
    setError('');
    setConfirmDelete(false);
    if (item) {
      setName(item.name);
      setCategory(item.category ?? '');
      setPrice(String(item.priceLkr));
      setDuration(String(item.durationMinutes ?? 30));
      setStock(String(item.stockQuantity ?? 0));
      setTrackInventory(item.trackInventory);
    } else {
      setName('');
      setCategory('');
      setPrice('');
      setDuration('30');
      setStock('0');
      setTrackInventory(false);
    }
  }, [visible, item]);

  const submit = async () => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || !price.trim() || Number(price) <= 0) {
      setError('Enter a name and a valid positive price.');
      return;
    }
    setError('');
    try {
      if (activeType === 'SERVICE') {
        const minutes = Number(duration);
        if (!Number.isInteger(minutes) || minutes < 5 || minutes > 1440) {
          setError('Service duration must be between 5 and 1440 minutes.');
          return;
        }
        if (item) {
          await updateItem.mutateAsync({ id: item.id, name: trimmedName, category: category.trim(), priceLkr: Number(price), durationMinutes: minutes });
          toast.show('Service updated.');
        } else {
          const payload: NewSalonService = { name: trimmedName, priceLkr: Number(price), durationMinutes: minutes };
          if (category.trim()) payload.category = category.trim();
          await createService.mutateAsync(payload);
          toast.show('Service created.');
        }
      } else {
        if (trackInventory && !/^\d{1,7}$/.test(stock.trim())) {
          setError('Stock must be a whole number from 0 to 9999999.');
          return;
        }
        if (item) {
          await updateItem.mutateAsync({ id: item.id, name: trimmedName, category: category.trim(), priceLkr: Number(price), trackInventory, stockQuantity: trackInventory ? Number(stock) : 0 });
          toast.show('Product updated.');
        } else {
          const payload: NewCatalogItem = { name: trimmedName, type: activeType, priceLkr: price.trim(), stockQuantity: trackInventory ? stock.trim() : '0', trackInventory };
          if (category.trim()) payload.category = category.trim();
          await createItem.mutateAsync(payload);
          toast.show('Product created.');
        }
      }
      onClose();
    } catch (reason) {
      setError(friendlyError(reason, { fallback: `The ${activeType === 'SERVICE' ? 'service' : 'product'} could not be saved. Please try again.` }));
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    setError('');
    try {
      await removeItem.mutateAsync(item.id);
      setConfirmDelete(false);
      toast.show(`${activeType === 'SERVICE' ? 'Service' : 'Product'} deleted.`);
      onClose();
    } catch (reason) {
      setConfirmDelete(false);
      setError(friendlyError(reason, { fallback: 'Could not delete item.' }));
    }
  };

  return (
    <>
      <AppBottomSheet visible={visible} title={`${isEdit ? 'Edit' : 'Add'} ${activeType === 'SERVICE' ? 'service' : 'product'}`} onClose={onClose} locked={pending}>
        <AppTextField label="Name" placeholder={activeType === 'SERVICE' ? 'e.g. Haircut' : 'e.g. Shampoo'} value={name} onChangeText={setName} maxLength={160} />
        <AppTextField label="Category (optional)" placeholder="e.g. Hair care" value={category} onChangeText={setCategory} maxLength={80} />
        <AppTextField label="Price (LKR)" placeholder="2500.00" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
        {activeType === 'SERVICE' ? <AppTextField label="Duration (minutes)" placeholder="30" value={duration} onChangeText={setDuration} keyboardType="number-pad" /> : <>
          <View style={styles.switchRow}>
            <View style={styles.switchCopy}>
              <Text style={[typeStyles.label, { color: colors.text }]}>Track inventory</Text>
              <Text style={[typeStyles.caption, { color: colors.textMuted }]}>Turn this on only when stock is set up for every selling branch.</Text>
            </View>
            <Switch value={trackInventory} onValueChange={setTrackInventory} trackColor={{ false: colors.borderStrong, true: colors.primarySoft }} thumbColor={trackInventory ? colors.primary : colors.textMuted} />
          </View>
          {trackInventory ? <AppTextField label="Opening stock" placeholder="0" value={stock} onChangeText={setStock} keyboardType="number-pad" /> : null}
        </>}
        <AppInlineError message={error} />
        <AppButton label={isEdit ? 'Save changes' : `Create ${activeType === 'SERVICE' ? 'service' : 'product'}`} loading={createItem.isPending || createService.isPending || updateItem.isPending} onPress={() => void submit()} />
        {isEdit ? <AppButton label={`Delete ${activeType === 'SERVICE' ? 'service' : 'product'}`} variant="danger" disabled={pending} onPress={() => setConfirmDelete(true)} /> : null}
      </AppBottomSheet>
      <AppDialog
        visible={confirmDelete}
        title={`Delete ${item?.name ?? 'item'}?`}
        message="It will be removed from your active catalog. Past receipts and appointments stay intact."
        confirmLabel="Delete"
        tone="danger"
        loading={removeItem.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}

function BranchSheet({ visible, branch, onClose, create, update, remove }: { visible: boolean; branch: BusinessProfile['branches'][number] | null; onClose: () => void; create: ReturnType<typeof useCreateBranch>; update: ReturnType<typeof useUpdateBranch>; remove: ReturnType<typeof useDeleteBranch> }) {
  const toast = useToast();
  const isEdit = !!branch;
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [address, setAddress] = useState('');
  const [timezone, setTimezone] = useState('Asia/Colombo');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pending = create.isPending || update.isPending || remove.isPending;

  useEffect(() => {
    if (!visible) return;
    setError('');
    setConfirmDelete(false);
    if (branch) {
      setName(branch.name);
      setCode(branch.code);
      setAddress(branch.address ?? '');
      setTimezone(branch.timezone || 'Asia/Colombo');
    } else {
      setName('');
      setCode('');
      setAddress('');
      setTimezone('Asia/Colombo');
    }
  }, [visible, branch]);

  const submit = async () => {
    const payload: NewBranch = { name: name.trim(), code: code.trim().toUpperCase(), timezone: timezone.trim() || undefined };
    if (address.trim()) payload.address = address.trim();
    if (payload.name.length < 2 || payload.code.length < 2) {
      setError('Enter a branch name and a code with at least 2 characters.');
      return;
    }
    setError('');
    try {
      if (branch) {
        await update.mutateAsync({ id: branch.id, name: payload.name, code: payload.code, address: address.trim(), timezone: payload.timezone });
        toast.show('Branch updated.');
      } else {
        await create.mutateAsync(payload);
        toast.show('Branch created.');
      }
      onClose();
    } catch (reason) {
      setError(friendlyError(reason, { fallback: 'The branch could not be saved. Please try again.' }));
    }
  };

  const handleDelete = async () => {
    if (!branch) return;
    setError('');
    try {
      await remove.mutateAsync(branch.id);
      setConfirmDelete(false);
      toast.show('Branch deleted.');
      onClose();
    } catch (reason) {
      setConfirmDelete(false);
      setError(friendlyError(reason, { fallback: 'Could not delete branch.' }));
    }
  };

  return (
    <>
      <AppBottomSheet visible={visible} title={isEdit ? 'Edit branch' : 'Add branch'} onClose={onClose} locked={pending}>
        <AppTextField label="Branch name" placeholder="e.g. Colombo City" value={name} onChangeText={setName} autoCapitalize="words" maxLength={100} />
        <AppTextField label="Branch code" placeholder="e.g. CMB" value={code} onChangeText={setCode} autoCapitalize="characters" maxLength={20} />
        <AppTextField label="Address (optional)" placeholder="Street or area" value={address} onChangeText={setAddress} maxLength={255} />
        <AppTextField label="Timezone" placeholder="Asia/Colombo" value={timezone} onChangeText={setTimezone} autoCapitalize="none" />
        <AppInlineError message={error} />
        <AppButton label={isEdit ? 'Save changes' : 'Create branch'} loading={create.isPending || update.isPending} onPress={() => void submit()} />
        {isEdit ? <AppButton label="Delete branch" variant="danger" disabled={pending} onPress={() => setConfirmDelete(true)} /> : null}
      </AppBottomSheet>
      <AppDialog
        visible={confirmDelete}
        title={`Delete ${branch?.name ?? 'branch'}?`}
        message="Branches with existing staff, appointments, sales, or cash shifts cannot be deleted."
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: spacing.xxl, padding: spacing.lg, paddingBottom: layout.screenBottomInset },
  row: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  businessCard: { borderRadius: radius.xl, gap: spacing.md, paddingVertical: spacing.xl },
  businessName: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
  group: { gap: spacing.md },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  headerActions: { flexDirection: 'row', gap: spacing.xs },
  catalogTrailing: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  editIconBtn: { alignItems: 'center', borderRadius: radius.pill, height: 34, justifyContent: 'center', width: 34 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  switchRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.md },
  switchCopy: { flex: 1, gap: spacing.xs },
  footerArt: { height: 86, marginHorizontal: -spacing.lg, marginTop: spacing.xxl, width: 'auto' },
});
