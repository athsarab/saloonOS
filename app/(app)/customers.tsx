import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Award, UserPlus, Users } from 'lucide-react-native';
import { AppBottomSheet } from '../../src/components/AppBottomSheet';
import { AppButton } from '../../src/components/AppButton';
import { AppHeader } from '../../src/components/AppHeader';
import { AppAvatar, AppListItem } from '../../src/components/AppListItem';
import { AppStatusBadge } from '../../src/components/AppStatusBadge';
import { AppSearchBar } from '../../src/components/AppSearchBar';
import { AppEmptyState, AppErrorState, AppInlineError, AppLoadingState } from '../../src/components/AppStates';
import { AppTextField } from '../../src/components/AppTextField';
import { useToast } from '../../src/components/AppToast';
import { Screen } from '../../src/components/ui';
import { emailPattern, friendlyError } from '../../src/lib/errors';
import { appointmentStatus, formatDateTime, fullName } from '../../src/lib/format';
import { usePermissions } from '../../src/lib/permissions';
import { Appointment, appointmentServiceNames, CustomerSort, NewCustomer, useCreateCustomer, useCustomer, useCustomerList } from '../../src/lib/salon-api';
import { useTheme } from '../../src/theme/ThemeProvider';
import { iconSize, layout, radius, spacing, type } from '../../src/theme/tokens';

type CustomerForm = { firstName: string; lastName: string; phone: string; email: string };
const emptyForm: CustomerForm = { firstName: '', lastName: '', phone: '', email: '' };

function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

const sortOptions: { value: CustomerSort; label: string }[] = [
  { value: 'recent', label: 'Recent' },
  { value: 'loyalty_asc', label: 'Loyalty ↑' },
  { value: 'loyalty_desc', label: 'Loyalty ↓' },
  { value: 'name', label: 'Name A–Z' },
];

export default function CustomersScreen() {
  const { colors } = useTheme();
  const { can } = usePermissions();
  const params = useLocalSearchParams<{ new?: string }>();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<CustomerSort>('recent');
  const [selectedId, setSelectedId] = useState<string>();
  const query = useDebounced(search.trim());
  const customers = useCustomerList(query, sort);
  const canAdd = can('customer.write');
  const [addingManually, setAdding] = useState(false);
  // The dashboard quick action opens the form with /(app)/customers?new=1
  const adding = canAdd && (addingManually || params.new === '1');
  const closeAdd = () => { setAdding(false); if (params.new) router.setParams({ new: undefined }); };

  const items = customers.data?.items ?? [];
  const total = customers.data?.total ?? 0;
  const detail = useCustomer(selectedId);

  return (
    <Screen>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <FlatList
          data={customers.isError ? [] : items}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={customers.isRefetching} onRefresh={() => void customers.refetch()} colors={[colors.primary]} tintColor={colors.primary} />}
          ListHeaderComponent={
            <View style={styles.header}>
              <AppHeader title="Customers" />
              <View style={styles.toolbar}>
                <View style={styles.searchWrap}><AppSearchBar value={search} onChangeText={setSearch} placeholder="Search name or phone" /></View>
                {canAdd ? <AppButton label="Add" size="sm" fullWidth={false} accessibilityLabel="Add customer" icon={<UserPlus color={colors.onPrimary} size={iconSize.sm + 2} />} onPress={() => setAdding(true)} style={styles.add} /> : null}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortRow}>
                {sortOptions.map((option) => {
                  const selected = sort === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setSort(option.value)}
                      style={[
                        styles.sortChip,
                        {
                          backgroundColor: selected ? colors.primarySoft : colors.surfaceMuted,
                          borderColor: selected ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={[type.caption, { color: selected ? colors.primary : colors.text }]}>{option.label}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              {customers.data && !customers.isError ? (
                <Text style={[type.caption, { color: colors.textMuted }]}>
                  {query ? `${total} ${total === 1 ? 'match' : 'matches'}` : `${total} ${total === 1 ? 'customer' : 'customers'}`}{total > items.length ? ` · showing ${items.length} most recent` : ''}
                </Text>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            customers.isPending ? <AppLoadingState label="Loading customers…" /> : customers.isError ? (
              <AppErrorState title="Couldn’t load customers" message={friendlyError(customers.error, { fallback: 'Please try again.' })} onRetry={() => void customers.refetch()} retrying={customers.isFetching} />
            ) : query ? (
              <AppEmptyState title="No matching customers" description={`Nothing found for “${query}”. Check the spelling or search by phone number.`} />
            ) : (
              <AppEmptyState
                icon={<Users color={colors.textSubtle} size={iconSize.lg} />}
                title="No customers yet"
                description="Add customers to keep their contact details ready for bookings and receipts."
                action={canAdd ? <AppButton label="Add first customer" fullWidth={false} onPress={() => setAdding(true)} /> : undefined}
              />
            )
          }
          renderItem={({ item, index }) => {
            const visits = item._count?.appointments ?? 0;
            const points = item.loyaltyPoints ?? 0;
            return (
              <View style={[styles.rowWrap, { borderColor: colors.border }, index === 0 && styles.first, index === items.length - 1 && styles.last]}>
                <AppListItem
                  divider={index > 0}
                  title={fullName(item)}
                  subtitle={[item.phone, `${visits} ${visits === 1 ? 'visit' : 'visits'}`].filter(Boolean).join(' · ') || 'No contact details'}
                  leading={<AppAvatar name={fullName(item)} />}
                  trailing={
                    <View style={[styles.loyaltyBadge, { backgroundColor: colors.primarySoft }]}>
                      <Award color={colors.primary} size={13} />
                      <Text style={[type.caption, { color: colors.primary }]}>{points} pts</Text>
                    </View>
                  }
                  onPress={() => setSelectedId(item.id)}
                />
              </View>
            );
          }}
        />
      </SafeAreaView>
      <AddCustomerSheet visible={adding} onClose={closeAdd} />
      <CustomerDetailSheet customer={detail.data} visible={!!selectedId} loading={detail.isPending} onClose={() => setSelectedId(undefined)} />
    </Screen>
  );
}

function CustomerDetailSheet({ customer, visible, loading, onClose }: { customer?: { firstName: string; lastName: string | null; phone: string | null; email: string | null; loyaltyPoints?: number; _count?: { appointments: number }; notes: string | null; appointments: Appointment[] }; visible: boolean; loading: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const visits = customer?._count?.appointments ?? customer?.appointments?.length ?? 0;
  return <AppBottomSheet visible={visible} title="Customer profile" onClose={onClose}>
    {loading ? <AppLoadingState label="Loading customer history…" /> : customer ? <>
      <Text style={[type.heading, { color: colors.text }]}>{fullName(customer)}</Text>
      <Text style={[type.body, { color: colors.textMuted }]}>{customer.phone || 'No phone number'}{customer.email ? ` · ${customer.email}` : ''}</Text>
      <View style={styles.detailStats}>
        <View style={[styles.loyaltyBadge, { backgroundColor: colors.primarySoft }]}>
          <Award color={colors.primary} size={14} />
          <Text style={[type.caption, { color: colors.primary }]}>{customer.loyaltyPoints ?? 0} loyalty pts</Text>
        </View>
        <View style={[styles.loyaltyBadge, { backgroundColor: colors.surfaceMuted }]}>
          <Text style={[type.caption, { color: colors.text }]}>{visits} {visits === 1 ? 'visit' : 'visits'}</Text>
        </View>
      </View>
      {customer.notes ? <Text style={[type.body, { color: colors.text }]}>{customer.notes}</Text> : null}
      <Text style={[type.heading, { color: colors.text }]}>Appointment history</Text>
      {!customer.appointments.length ? <Text style={[type.body, { color: colors.textMuted }]}>No appointments recorded for this customer.</Text> : customer.appointments.map((item) => <View key={item.id} style={styles.historyRow}><View style={styles.flex}><Text style={[type.bodyStrong, { color: colors.text }]}>{appointmentServiceNames(item)}</Text><Text style={[type.caption, { color: colors.textMuted }]}>{formatDateTime(item.startsAt)}</Text></View><AppStatusBadge label={appointmentStatus[item.status]?.label ?? item.status} tone={appointmentStatus[item.status]?.tone ?? 'neutral'} /></View>)}
    </> : null}
  </AppBottomSheet>;
}

function AddCustomerSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const toast = useToast();
  const create = useCreateCustomer();
  const submitting = useRef(false);
  const { control, handleSubmit, reset, setError, formState: { errors } } = useForm<CustomerForm>({ defaultValues: emptyForm, mode: 'onTouched' });

  const submit = async (values: CustomerForm) => {
    if (submitting.current) return;
    submitting.current = true;
    const payload: NewCustomer = { firstName: values.firstName.trim() };
    if (values.lastName.trim()) payload.lastName = values.lastName.trim();
    if (values.phone.trim()) payload.phone = values.phone.trim();
    if (values.email.trim()) payload.email = values.email.trim().toLowerCase();
    try {
      const created = await create.mutateAsync(payload);
      reset(emptyForm);
      onClose();
      toast.show(`${fullName(created)} added`);
    } catch (error) {
      setError('root', { message: friendlyError(error, { fallback: 'The customer could not be saved. Please try again.', byStatus: { 409: 'A customer with this email already exists.' } }) });
    } finally {
      submitting.current = false;
    }
  };

  return (
    <AppBottomSheet visible={visible} title="Add customer" onClose={onClose} locked={create.isPending}>
      <Controller control={control} name="firstName" rules={{ validate: (value) => value.trim().length > 0 || 'Enter the customer’s first name' }} render={({ field }) => (
        <AppTextField label="First name" required placeholder="e.g. Nadeesha" autoCapitalize="words" autoComplete="name-given" textContentType="givenName" returnKeyType="next" maxLength={80} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.firstName?.message} />
      )} />
      <Controller control={control} name="lastName" render={({ field }) => (
        <AppTextField label="Last name (optional)" placeholder="e.g. Fernando" autoCapitalize="words" autoComplete="name-family" textContentType="familyName" maxLength={80} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} />
      )} />
      <Controller control={control} name="phone" rules={{ validate: (value) => !value.trim() || /^\+?[\d\s-]{7,20}$/.test(value.trim()) || 'Enter a valid phone number' }} render={({ field }) => (
        <AppTextField label="Mobile number (optional)" placeholder="e.g. 077 123 4567" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={32} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.phone?.message} />
      )} />
      <Controller control={control} name="email" rules={{ validate: (value) => !value.trim() || emailPattern.test(value.trim()) || 'Enter a valid email address' }} render={({ field }) => (
        <AppTextField label="Email (optional)" placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" maxLength={320} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.email?.message} />
      )} />
      <AppInlineError message={errors.root?.message} />
      <AppButton label="Save customer" loading={create.isPending} onPress={() => void handleSubmit(submit)()} />
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: layout.screenBottomInset },
  header: { gap: spacing.md, marginBottom: spacing.md },
  toolbar: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, minWidth: 0 },
  searchWrap: { flex: 1, minWidth: 0 },
  add: { minHeight: 46 },
  rowWrap: { borderLeftWidth: 1, borderRightWidth: 1, overflow: 'hidden' },
  first: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, borderTopWidth: 1 },
  last: { borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, borderBottomWidth: 1 },
  historyRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.md },
  sortRow: { flexDirection: 'row', gap: spacing.xs, paddingVertical: 2 },
  sortChip: { alignItems: 'center', borderRadius: radius.pill, borderWidth: 1, justifyContent: 'center', minHeight: 36, paddingHorizontal: spacing.md },
  loyaltyBadge: { alignItems: 'center', borderRadius: radius.pill, flexDirection: 'row', gap: 4, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  detailStats: { flexDirection: 'row', gap: spacing.xs, marginVertical: spacing.xs },
});
