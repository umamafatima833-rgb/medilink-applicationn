import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Tab = 'Home' | 'Patients' | 'Doctors' | 'Visits' | 'Emergency' | 'Hospitals';
type Doctor = {
  id: number;
  name: string;
  specialty: string;
  rating: number;
  distance: number;
  available: boolean;
};
type Patient = { id: number; name: string; age: number; phone: string };
type HistoryEntry = { diagnosis: string; medicine: string; date: string };
type Appointment = { token: number; patient: string; doctorId: number };
type EmergencyCase = { token: number; name: string; condition: string; priority: number };

const initialDoctors: Doctor[] = [
  { id: 1, name: 'Dr. Sarah Ahmed', specialty: 'Cardiologist', rating: 4.9, distance: 2.4, available: true },
  { id: 2, name: 'Dr. Omar Khan', specialty: 'Dermatologist', rating: 4.8, distance: 3.1, available: true },
  { id: 3, name: 'Dr. Ayesha Malik', specialty: 'General Physician', rating: 4.7, distance: 1.8, available: false },
];
const initialPatients: Patient[] = [
  { id: 1024, name: 'Noor Fatima', age: 28, phone: '+92 300 1234567' },
  { id: 1025, name: 'Hamza Ali', age: 41, phone: '+92 321 7654321' },
];
const initialAppointments: Appointment[] = [
  { token: 100, patient: 'Noor Fatima', doctorId: 1 },
  { token: 101, patient: 'Hamza Ali', doctorId: 3 },
];
const specialties: Record<string, string> = {
  'chest pain': 'Cardiologist',
  'heart problem': 'Cardiologist',
  'skin rash': 'Dermatologist',
  'skin problem': 'Dermatologist',
  'tooth pain': 'Dentist',
  'dental problem': 'Dentist',
};
const tabNames: Tab[] = ['Home', 'Patients', 'Doctors', 'Visits', 'Emergency', 'Hospitals'];

function isTab(value: unknown): value is Tab {
  return typeof value === 'string' && tabNames.some((tabName) => tabName === value);
}

function ActionButton({
  label,
  onPress,
  secondary = false,
  compact = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.buttonSecondary,
        compact && styles.buttonCompact,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{label}</Text>
    </Pressable>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'number-pad' | 'decimal-pad' | 'phone-pad';
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={value}
      />
    </View>
  );
}

function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
          <Text style={styles.linkText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function EmptyState({ icon, title, detail }: { icon: string; title: string; detail: string }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>{icon}</Text>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.mutedText}>{detail}</Text>
    </View>
  );
}

function ModalSheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={visible}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
        <Pressable accessibilityLabel="Close form" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <View style={styles.modalTitleRow}>
            <Text style={styles.modalTitle}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={10}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const colors = {
  ink: '#16332F',
  muted: '#7C918C',
  green: '#087F68',
  deepGreen: '#075B4E',
  pale: '#E8F4F0',
  canvas: '#F5F8F6',
  line: '#E7EEEB',
  white: '#FFFFFF',
  orange: '#EF9751',
  red: '#D95454',
  mint: '#D7F2E9',
};

export default function App() {
  const router = useRouter();
  const { tab: routeTab } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(isTab(routeTab) ? routeTab : 'Home');
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const [doctors, setDoctors] = useState<Doctor[]>(initialDoctors);
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [emergencies, setEmergencies] = useState<EmergencyCase[]>([]);
  const [modal, setModal] = useState<'patient' | 'appointment' | 'emergency' | 'doctor' | 'history' | null>(null);
  const [medicalHistory, setMedicalHistory] = useState<Record<number, HistoryEntry[]>>({});
  const [historyPatient, setHistoryPatient] = useState<Patient | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [bookingName, setBookingName] = useState('');
  const [bookingDoctor, setBookingDoctor] = useState<number | null>(null);
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyCondition, setEmergencyCondition] = useState('');
  const [emergencyPriority, setEmergencyPriority] = useState(2);
  const [doctorName, setDoctorName] = useState('');
  const [doctorSpecialty, setDoctorSpecialty] = useState('');
  const [doctorRating, setDoctorRating] = useState('');
  const [doctorDistance, setDoctorDistance] = useState('');
  const [historyDiagnosis, setHistoryDiagnosis] = useState('');
  const [historyMedicine, setHistoryMedicine] = useState('');
  const [historyDate, setHistoryDate] = useState('');
  const [symptom, setSymptom] = useState('');
  const [recommendedSpecialty, setRecommendedSpecialty] = useState<string | null>(null);

  const orderedDoctors = useMemo(
    () =>
      [...doctors].sort(
        (a, b) => Number(b.available) - Number(a.available) || b.rating - a.rating || a.distance - b.distance,
      ),
    [doctors],
  );
  const availableDoctors = orderedDoctors.filter((doctor) => doctor.available);

  useEffect(() => {
    setTab(isTab(routeTab) ? routeTab : 'Home');
  }, [routeTab]);

  const navigateTab = (nextTab: Tab) => {
    setTab(nextTab);
    router.setParams({ tab: nextTab });
  };
  const openTab = navigateTab;
  const openBooking = (name = '') => {
    setBookingName(name);
    setBookingDoctor(availableDoctors[0]?.id ?? null);
    setModal('appointment');
  };

  const savePatient = () => {
    const age = Number(patientAge);
    if (!patientName.trim() || !Number.isInteger(age) || age < 0 || !patientPhone.trim()) {
      Alert.alert('Check the details', 'Enter a name, a valid age, and a contact number.');
      return;
    }
    setPatients((current) => [
      { id: Math.max(1000, ...current.map((patient) => patient.id)) + 1, name: patientName.trim(), age, phone: patientPhone.trim() },
      ...current,
    ]);
    setPatientName('');
    setPatientAge('');
    setPatientPhone('');
    setModal(null);
  };

  const saveAppointment = () => {
    if (!bookingName.trim() || bookingDoctor === null) {
      Alert.alert('Complete your booking', 'Enter the patient name and choose an available doctor.');
      return;
    }
    setAppointments((current) => [
      ...current,
      { token: Math.max(99, ...current.map((item) => item.token)) + 1, patient: bookingName.trim(), doctorId: bookingDoctor },
    ]);
    setModal(null);
    navigateTab('Visits');
  };

  const saveEmergency = () => {
    if (!emergencyName.trim() || !emergencyCondition.trim()) {
      Alert.alert('Missing details', 'Enter the patient name and condition.');
      return;
    }
    setEmergencies((current) =>
      [...current, { token: Math.max(499, ...current.map((item) => item.token)) + 1, name: emergencyName.trim(), condition: emergencyCondition.trim(), priority: emergencyPriority }]
        .sort((a, b) => b.priority - a.priority || a.token - b.token),
    );
    setEmergencyName('');
    setEmergencyCondition('');
    setEmergencyPriority(2);
    setModal(null);
    navigateTab('Emergency');
  };

  const serveNext = () => {
    if (emergencies.length > 0) {
      setEmergencies((current) => current.slice(1));
      Alert.alert('Emergency patient served', 'The highest-priority patient has been moved to care.');
      return;
    }
    if (appointments.length > 0) {
      setAppointments((current) => current.slice(1));
      Alert.alert('Next appointment', 'The next routine patient has been checked in.');
      return;
    }
    Alert.alert('All clear', 'There are no patients waiting right now.');
  };

  const removeAppointment = (token: number) => {
    setAppointments((current) => current.filter((item) => item.token !== token));
  };

  const toggleAvailability = (id: number) => {
    setDoctors((current) => current.map((doctor) => (doctor.id === id ? { ...doctor, available: !doctor.available } : doctor)));
  };

  const saveDoctor = () => {
    const rating = Number(doctorRating);
    const distance = Number(doctorDistance);
    if (!doctorName.trim() || !doctorSpecialty.trim() || !Number.isFinite(rating) || rating < 0 || rating > 5 || !Number.isFinite(distance) || distance < 0) {
      Alert.alert('Check the details', 'Enter a name, specialty, rating from 0 to 5, and a valid distance.');
      return;
    }
    setDoctors((current) => [
      { id: Math.max(0, ...current.map((doctor) => doctor.id)) + 1, name: doctorName.trim(), specialty: doctorSpecialty.trim(), rating, distance, available: true },
      ...current,
    ]);
    setDoctorName('');
    setDoctorSpecialty('');
    setDoctorRating('');
    setDoctorDistance('');
    setModal(null);
  };

  const saveHistory = () => {
    if (!historyPatient || !historyDiagnosis.trim() || !historyMedicine.trim() || !historyDate.trim()) {
      Alert.alert('Complete the history', 'Add a diagnosis, medicine, and date.');
      return;
    }
    setMedicalHistory((current) => ({
      ...current,
      [historyPatient.id]: [
        ...(current[historyPatient.id] ?? []),
        { diagnosis: historyDiagnosis.trim(), medicine: historyMedicine.trim(), date: historyDate.trim() },
      ],
    }));
    setHistoryDiagnosis('');
    setHistoryMedicine('');
    setHistoryDate('');
    setModal(null);
  };

  const renderHome = () => (
    <>
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.eyebrow}>CITYMED · YOUR CARE, CONNECTED</Text>
            <Text style={styles.heroTitle}>A healthier{'\n'}day starts here.</Text>
          </View>
          <View style={styles.heroMark}><Text style={styles.heroMarkText}>✚</Text></View>
        </View>
        <Text style={styles.heroCaption}>Find trusted care and keep every visit in one place.</Text>
        <ActionButton label="Find a doctor  →" onPress={() => navigateTab('Doctors')} />
        <View style={styles.heroDecoration} />
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>🩺</Text>
          <Text style={styles.statNumber}>{doctors.length}</Text>
          <Text style={styles.statLabel}>Doctors</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📅</Text>
          <Text style={styles.statNumber}>{appointments.length}</Text>
          <Text style={styles.statLabel}>In queue</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>🚑</Text>
          <Text style={styles.statNumber}>{emergencies.length}</Text>
          <Text style={styles.statLabel}>Emergency</Text>
        </View>
      </View>

      <SectionTitle title="Quick access" />
      <View style={styles.quickGrid}>
        <Pressable style={styles.quickCard} onPress={() => setModal('appointment')}>
          <Text style={styles.quickIcon}>📆</Text><Text style={styles.quickTitle}>Book a visit</Text><Text style={styles.quickHint}>Get in the queue</Text>
        </Pressable>
        <Pressable style={styles.quickCard} onPress={() => setModal('patient')}>
          <Text style={styles.quickIcon}>👤</Text><Text style={styles.quickTitle}>Add patient</Text><Text style={styles.quickHint}>Create a profile</Text>
        </Pressable>
      </View>

      <Pressable style={styles.emergencyBanner} onPress={() => setModal('emergency')}>
        <View style={styles.emergencyIcon}><Text style={styles.emergencyIconText}>!</Text></View>
        <View style={styles.flex}>
          <Text style={styles.emergencyTitle}>Need urgent care?</Text>
          <Text style={styles.emergencySubtitle}>Register an emergency patient</Text>
        </View>
        <Text style={styles.arrow}>›</Text>
      </Pressable>

      <SectionTitle title="Your care team" action="See all" onAction={() => navigateTab('Doctors')} />
      {orderedDoctors.slice(0, 2).map((doctor) => <DoctorCard doctor={doctor} key={doctor.id} onToggle={() => toggleAvailability(doctor.id)} />)}

      <SectionTitle title="Nearby hospitals" action="View all" onAction={() => navigateTab('Hospitals')} />
      <HospitalCard name="City Care Hospital" distance="3 km away" label="Open 24 hours" icon="🏥" />
      <HospitalCard name="General Trauma Center" distance="6 km away" label="Emergency care" icon="✚" />
    </>
  );

  const renderPatients = () => (
    <>
      <View style={styles.pageIntro}>
        <Text style={styles.pageEyebrow}>YOUR RECORDS</Text>
        <Text style={styles.pageTitle}>Patients</Text>
        <Text style={styles.pageSubtitle}>Profiles and contact details, all together.</Text>
      </View>
      <ActionButton label="+  Add patient" onPress={() => setModal('patient')} />
      <SectionTitle title={`${patients.length} registered patients`} />
      {patients.map((patient) => (
        <View key={patient.id} style={styles.patientCard}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{patient.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</Text></View>
          <View style={styles.flex}>
            <Text style={styles.cardTitle}>{patient.name}</Text>
            <Text style={styles.mutedText}>Patient #{patient.id} · Age {patient.age}</Text>
            <Text style={styles.phoneText}>☎  {patient.phone}</Text>
            {(medicalHistory[patient.id] ?? []).map((entry, index) => (
              <View key={`${patient.id}-${index}`} style={styles.historyEntry}>
                <Text style={styles.historyDiagnosis}>{entry.diagnosis}</Text>
                <Text style={styles.mutedText}>{entry.medicine} · {entry.date}</Text>
              </View>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setHistoryPatient(patient);
                setModal('history');
              }}
              style={styles.historyButton}
            >
              <Text style={styles.historyButtonText}>+ Add medical history</Text>
            </Pressable>
          </View>
        </View>
      ))}
      {patients.length === 0 ? <EmptyState icon="👤" title="No patients yet" detail="Add a patient to get started." /> : null}
      <View style={styles.infoNote}><Text style={styles.infoNoteIcon}>🔒</Text><Text style={styles.infoNoteText}>Patient details stay on this device in this demo.</Text></View>
    </>
  );

  const renderDoctors = () => (
    <>
      <View style={styles.pageIntro}>
        <Text style={styles.pageEyebrow}>EXPERT CARE</Text>
        <Text style={styles.pageTitle}>Find your doctor</Text>
        <Text style={styles.pageSubtitle}>Search by symptom and meet the right specialist.</Text>
      </View>
      <ActionButton label="+  Add doctor" onPress={() => setModal('doctor')} secondary />
      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          accessibilityLabel="Search symptoms"
          onChangeText={setSymptom}
          placeholder="Try “chest pain” or “skin rash”"
          placeholderTextColor={colors.muted}
          style={styles.searchInput}
          value={symptom}
          onSubmitEditing={() => {
            const result = specialties[symptom.trim().toLowerCase()];
            setRecommendedSpecialty(result ?? 'General Physician');
          }}
          returnKeyType="search"
        />
      </View>
      <ActionButton label="Find a specialist" onPress={() => {
        const result = specialties[symptom.trim().toLowerCase()];
        setRecommendedSpecialty(result ?? 'General Physician');
      }} />
      {recommendedSpecialty ? (
        <View style={styles.recommendation}>
          <Text style={styles.recommendationLabel}>RECOMMENDED SPECIALTY</Text>
          <Text style={styles.recommendationTitle}>✦  {recommendedSpecialty}</Text>
        </View>
      ) : null}
      <SectionTitle title="Top rated doctors" />
      {orderedDoctors.filter((doctor) => !recommendedSpecialty || doctor.specialty === recommendedSpecialty).map((doctor) => (
        <DoctorCard doctor={doctor} key={doctor.id} onToggle={() => toggleAvailability(doctor.id)} />
      ))}
      {orderedDoctors.filter((doctor) => !recommendedSpecialty || doctor.specialty === recommendedSpecialty).length === 0 ? (
        <EmptyState icon="🩺" title="No specialist listed yet" detail="Try another symptom or ask our care team." />
      ) : null}
      <SectionTitle title="Specialties" />
      <View style={styles.chipRow}>
        {['Cardiologist', 'Dermatologist', 'Dentist', 'General Physician'].map((item) => (
          <Pressable key={item} onPress={() => setRecommendedSpecialty(item)} style={styles.chip}><Text style={styles.chipText}>{item}</Text></Pressable>
        ))}
      </View>
    </>
  );

  const renderVisits = () => (
    <>
      <View style={styles.pageIntro}>
        <Text style={styles.pageEyebrow}>ROUTINE CARE</Text>
        <Text style={styles.pageTitle}>Appointments</Text>
        <Text style={styles.pageSubtitle}>Your next visit is just a tap away.</Text>
      </View>
      <View style={styles.queueSummary}>
        <View style={styles.queueDot} />
        <View style={styles.flex}>
          <Text style={styles.queueSummaryTitle}>{appointments.length} {appointments.length === 1 ? 'patient' : 'patients'} waiting</Text>
          <Text style={styles.mutedText}>Appointments are served in token order</Text>
        </View>
        <Text style={styles.queueSummaryIcon}>⏱</Text>
      </View>
      <ActionButton label="+  Book an appointment" onPress={() => openBooking()} />
      {appointments.length > 0 ? (
        <>
          <SectionTitle title="Waiting list" />
          {appointments.map((item, index) => {
            const doctor = doctors.find((entry) => entry.id === item.doctorId);
            return (
              <View key={item.token} style={styles.appointmentCard}>
                <View style={styles.tokenBadge}><Text style={styles.tokenPrefix}>TOKEN</Text><Text style={styles.tokenNumber}>{item.token}</Text></View>
                <View style={styles.flex}>
                  <Text style={styles.cardTitle}>{item.patient}</Text>
                  <Text style={styles.mutedText}>{doctor?.name ?? 'Doctor'} · {doctor?.specialty ?? 'Specialist'}</Text>
                  <Text style={styles.positionText}>{index === 0 ? '● Next in line' : `○ ${index} ${index === 1 ? 'patient' : 'patients'} ahead`}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Cancel appointment for ${item.patient}`} onPress={() => removeAppointment(item.token)} hitSlop={8}>
                  <Text style={styles.closeText}>✕</Text>
                </Pressable>
              </View>
            );
          })}
          <ActionButton label="Serve next patient" onPress={serveNext} secondary />
        </>
      ) : <EmptyState icon="📆" title="The queue is clear" detail="Book an appointment to add the first patient." />}
      <SectionTitle title="Doctor availability" />
      {doctors.map((doctor) => (
        <Pressable key={doctor.id} onPress={() => toggleAvailability(doctor.id)} style={styles.availabilityRow}>
          <View style={styles.avatarSmall}><Text style={styles.avatarText}>{doctor.name.split(' ')[1]?.[0] ?? 'D'}</Text></View>
          <View style={styles.flex}><Text style={styles.cardTitle}>{doctor.name}</Text><Text style={styles.mutedText}>{doctor.specialty}</Text></View>
          <Text style={[styles.statusPill, doctor.available ? styles.statusAvailable : styles.statusUnavailable]}>{doctor.available ? 'Available' : 'Off duty'}</Text>
        </Pressable>
      ))}
    </>
  );

  const renderEmergency = () => (
    <>
      <View style={styles.urgentHero}>
        <View style={styles.urgentMark}><Text style={styles.urgentMarkText}>+</Text></View>
        <Text style={styles.pageEyebrowLight}>PRIORITY CARE</Text>
        <Text style={styles.urgentTitle}>Emergency{'\n'}response</Text>
        <Text style={styles.urgentCaption}>Critical cases are placed first. In a life-threatening situation, contact local emergency services.</Text>
      </View>
      <ActionButton label="+  Register emergency patient" onPress={() => setModal('emergency')} />
      <SectionTitle title={`Waiting · ${emergencies.length}`} />
      {emergencies.map((patient, index) => (
        <View key={patient.token} style={[styles.emergencyCase, index === 0 && styles.emergencyCaseFirst]}>
          <View style={[styles.priorityBadge, patient.priority === 3 ? styles.priorityCritical : patient.priority === 2 ? styles.prioritySerious : styles.priorityUrgent]}>
            <Text style={styles.priorityBadgeText}>{patient.priority === 3 ? 'CRITICAL' : patient.priority === 2 ? 'SERIOUS' : 'URGENT'}</Text>
          </View>
          <Text style={styles.emergencyPatientName}>{patient.name}</Text>
          <Text style={styles.mutedText}>{patient.condition}</Text>
          <View style={styles.caseFooter}><Text style={styles.tokenPrefix}>E-{patient.token}</Text><Text style={styles.positionText}>{index === 0 ? 'Next for care' : 'In queue'}</Text></View>
        </View>
      ))}
      {emergencies.length === 0 ? <EmptyState icon="💚" title="No emergencies waiting" detail="New cases will appear here in priority order." /> : null}
      {emergencies.length > 0 ? <ActionButton label="Treat highest priority" onPress={serveNext} secondary /> : null}
      <View style={styles.safetyNote}><Text style={styles.safetyIcon}>ℹ</Text><Text style={styles.safetyText}>Priority is organized as critical, serious, then urgent. This demo does not contact emergency services.</Text></View>
    </>
  );

  const renderHospitals = () => (
    <>
      <View style={styles.pageIntro}>
        <Text style={styles.pageEyebrow}>CARE AROUND YOU</Text>
        <Text style={styles.pageTitle}>Nearby hospitals</Text>
        <Text style={styles.pageSubtitle}>A few places to find care nearby.</Text>
      </View>
      <HospitalCard name="City Care Hospital" distance="3 km away" label="Open 24 hours" icon="🏥" />
      <HospitalCard name="General Trauma Center" distance="6 km away" label="Emergency care" icon="✚" />
      <HospitalCard name="Heart & Spine Institute" distance="9 km away" label="Specialist center" icon="💚" />
      <View style={styles.safetyNote}><Text style={styles.safetyIcon}>ℹ</Text><Text style={styles.safetyText}>Distances are sample information from the original project and are not live directions.</Text></View>
    </>
  );

  const navItems: { key: Tab; icon: string; label: string }[] = [
    { key: 'Home', icon: '⌂', label: 'Home' },
    { key: 'Patients', icon: '◉', label: 'Patients' },
    { key: 'Doctors', icon: '✚', label: 'Doctors' },
    { key: 'Visits', icon: '▣', label: 'Visits' },
    { key: 'Emergency', icon: '!', label: 'Emergency' },
  ];

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      <View style={styles.topBar}>
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>✚</Text></View>
        <View style={styles.brandTextWrap}>
          <Text style={styles.brandName}>citymed</Text>
          <Text style={styles.brandCaption}>CARE MADE CLOSER</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => navigateTab('Patients')} style={styles.profileButton}>
          <Text style={styles.profileInitials}>CF</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {tab === 'Home' ? renderHome() : null}
        {tab === 'Patients' ? renderPatients() : null}
        {tab === 'Doctors' ? renderDoctors() : null}
        {tab === 'Visits' ? renderVisits() : null}
        {tab === 'Emergency' ? renderEmergency() : null}
        {tab === 'Hospitals' ? renderHospitals() : null}
      </ScrollView>

      <View style={styles.bottomBar}>
        {navItems.map((item) => {
          const active = tab === item.key;
          return (
            <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} key={item.key} onPress={() => openTab(item.key)} style={styles.navItem}>
              <View style={[styles.navIconWrap, active && (item.key === 'Emergency' ? styles.navIconUrgent : styles.navIconActive)]}>
                <Text style={[styles.navIcon, active && styles.navIconSelected, active && item.key === 'Emergency' && styles.navIconEmergency]}>{item.icon}</Text>
              </View>
              <Text style={[styles.navLabel, active && styles.navLabelActive, active && item.key === 'Emergency' && styles.navLabelUrgent]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <ModalSheet visible={modal === 'patient'} onClose={() => setModal(null)} title="New patient">
        <Text style={styles.modalSubtitle}>Add someone to your patient list.</Text>
        <Field label="Full name" placeholder="e.g. Noor Fatima" value={patientName} onChangeText={setPatientName} />
        <View style={styles.formRow}>
          <View style={styles.formAge}><Field label="Age" placeholder="28" value={patientAge} onChangeText={setPatientAge} keyboardType="number-pad" /></View>
          <View style={styles.formPhone}><Field label="Contact number" placeholder="+92 300 0000000" value={patientPhone} onChangeText={setPatientPhone} keyboardType="phone-pad" /></View>
        </View>
        <ActionButton label="Save patient" onPress={savePatient} />
      </ModalSheet>

      <ModalSheet visible={modal === 'appointment'} onClose={() => setModal(null)} title="Book a visit">
        <Text style={styles.modalSubtitle}>Join the routine appointment queue.</Text>
        <Field label="Patient name" placeholder="Enter patient name" value={bookingName} onChangeText={setBookingName} />
        <Text style={styles.fieldLabel}>Choose a doctor</Text>
        {availableDoctors.length === 0 ? <Text style={styles.mutedText}>No doctors are available right now.</Text> : null}
        {availableDoctors.map((doctor) => (
          <Pressable key={doctor.id} onPress={() => setBookingDoctor(doctor.id)} style={[styles.doctorChoice, bookingDoctor === doctor.id && styles.doctorChoiceSelected]}>
            <View style={styles.flex}><Text style={styles.cardTitle}>{doctor.name}</Text><Text style={styles.mutedText}>{doctor.specialty}</Text></View>
            <Text style={styles.choiceCheck}>{bookingDoctor === doctor.id ? '●' : '○'}</Text>
          </Pressable>
        ))}
        <ActionButton label="Confirm appointment" onPress={saveAppointment} />
      </ModalSheet>

      <ModalSheet visible={modal === 'emergency'} onClose={() => setModal(null)} title="Emergency patient">
        <Text style={styles.modalSubtitle}>Critical cases are prioritized automatically.</Text>
        <Field label="Patient name" placeholder="Enter patient name" value={emergencyName} onChangeText={setEmergencyName} />
        <Field label="Condition" placeholder="Describe the condition" value={emergencyCondition} onChangeText={setEmergencyCondition} />
        <Text style={styles.fieldLabel}>Priority level</Text>
        <View style={styles.priorityOptions}>
          {[{ value: 3, label: 'Critical' }, { value: 2, label: 'Serious' }, { value: 1, label: 'Urgent' }].map((item) => (
            <Pressable key={item.value} onPress={() => setEmergencyPriority(item.value)} style={[styles.priorityOption, emergencyPriority === item.value && styles.priorityOptionSelected]}>
              <Text style={[styles.priorityOptionText, emergencyPriority === item.value && styles.priorityOptionTextSelected]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
        <ActionButton label="Add to emergency queue" onPress={saveEmergency} />
      </ModalSheet>

      <ModalSheet visible={modal === 'doctor'} onClose={() => setModal(null)} title="Add a doctor">
        <Text style={styles.modalSubtitle}>Add a specialist to the care directory.</Text>
        <Field label="Doctor name" placeholder="e.g. Dr. Sana Malik" value={doctorName} onChangeText={setDoctorName} />
        <Field label="Specialty" placeholder="e.g. Cardiologist" value={doctorSpecialty} onChangeText={setDoctorSpecialty} />
        <View style={styles.formRow}>
          <View style={styles.formHalf}><Field label="Rating (0–5)" placeholder="4.8" value={doctorRating} onChangeText={setDoctorRating} keyboardType="decimal-pad" /></View>
          <View style={styles.formHalf}><Field label="Distance (km)" placeholder="2.5" value={doctorDistance} onChangeText={setDoctorDistance} keyboardType="decimal-pad" /></View>
        </View>
        <ActionButton label="Add to directory" onPress={saveDoctor} />
      </ModalSheet>

      <ModalSheet visible={modal === 'history'} onClose={() => setModal(null)} title="Medical history">
        <Text style={styles.modalSubtitle}>{historyPatient ? `Add a visit for ${historyPatient.name}.` : 'Add a patient visit.'}</Text>
        <Field label="Diagnosis" placeholder="Enter diagnosis" value={historyDiagnosis} onChangeText={setHistoryDiagnosis} />
        <Field label="Medicine" placeholder="Enter medicine" value={historyMedicine} onChangeText={setHistoryMedicine} />
        <Field label="Date" placeholder="e.g. 04 Dec 2026" value={historyDate} onChangeText={setHistoryDate} />
        <ActionButton label="Save medical history" onPress={saveHistory} />
      </ModalSheet>
    </View>
  );
}

function DoctorCard({ doctor, onToggle }: { doctor: Doctor; onToggle: () => void }) {
  return (
    <View style={styles.doctorCard}>
      <View style={styles.doctorAvatar}><Text style={styles.doctorAvatarText}>{doctor.name.split(' ').slice(1).map((part) => part[0]).join('').replace('.', '').slice(0, 2)}</Text></View>
      <View style={styles.flex}>
        <Text style={styles.cardTitle}>{doctor.name}</Text>
        <Text style={styles.doctorSpecialty}>{doctor.specialty}</Text>
        <View style={styles.doctorMeta}><Text style={styles.rating}>★ {doctor.rating.toFixed(1)}</Text><Text style={styles.metaDivider}>·</Text><Text style={styles.mutedText}>{doctor.distance.toFixed(1)} km</Text></View>
      </View>
      <View style={styles.doctorRight}>
        <View style={[styles.onlineDot, !doctor.available && styles.offlineDot]} />
        <Text style={[styles.onlineLabel, !doctor.available && styles.offlineLabel]}>{doctor.available ? 'Available' : 'Away'}</Text>
        <Pressable accessibilityRole="button" onPress={onToggle}><Text style={styles.availabilityAction}>Change</Text></Pressable>
      </View>
    </View>
  );
}

function HospitalCard({ name, distance, label, icon }: { name: string; distance: string; label: string; icon: string }) {
  return (
    <View style={styles.hospitalCard}>
      <View style={styles.hospitalIcon}><Text style={styles.hospitalIconText}>{icon}</Text></View>
      <View style={styles.flex}>
        <Text style={styles.cardTitle}>{name}</Text>
        <Text style={styles.mutedText}>{label}</Text>
      </View>
      <View style={styles.distancePill}><Text style={styles.distanceText}>{distance}</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.canvas },
  topBar: { height: 74, paddingHorizontal: 22, paddingTop: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.canvas },
  brandMark: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green },
  brandMarkText: { color: colors.white, fontSize: 22, fontWeight: '800' },
  brandTextWrap: { marginLeft: 10, flex: 1 },
  brandName: { color: colors.ink, fontSize: 20, fontWeight: '800', letterSpacing: -0.8 },
  brandCaption: { color: colors.muted, fontSize: 8, fontWeight: '700', letterSpacing: 1.35, marginTop: 1 },
  profileButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  profileInitials: { color: colors.deepGreen, fontSize: 12, fontWeight: '800' },
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32 },
  hero: { minHeight: 230, backgroundColor: colors.deepGreen, borderRadius: 27, padding: 22, overflow: 'hidden', justifyContent: 'space-between', marginBottom: 17 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between' },
  eyebrow: { color: '#A8D9CA', fontSize: 9, fontWeight: '700', letterSpacing: 1.45 },
  heroTitle: { color: colors.white, fontSize: 30, lineHeight: 34, fontWeight: '800', letterSpacing: -0.9, marginTop: 12 },
  heroMark: { width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  heroMarkText: { color: '#B9E6D9', fontSize: 25, fontWeight: '800' },
  heroCaption: { color: '#C4DED7', fontSize: 12, marginTop: 12, marginBottom: 15 },
  heroDecoration: { position: 'absolute', width: 125, height: 125, borderRadius: 63, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', right: -48, bottom: -56 },
  button: { minHeight: 49, borderRadius: 15, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, marginBottom: 18 },
  buttonText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  buttonSecondary: { backgroundColor: colors.pale, borderWidth: 1, borderColor: '#CEE6DD' },
  buttonTextSecondary: { color: colors.deepGreen },
  buttonCompact: { minHeight: 40, paddingHorizontal: 12 },
  pressed: { opacity: 0.78 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 25 },
  statCard: { flex: 1, minHeight: 97, backgroundColor: colors.white, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 12, borderWidth: 1, borderColor: colors.line },
  statIcon: { fontSize: 15, marginBottom: 4 },
  statNumber: { color: colors.ink, fontSize: 22, lineHeight: 25, fontWeight: '800' },
  statLabel: { color: colors.muted, fontSize: 10, marginTop: 2 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9, marginBottom: 12 },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.25 },
  linkText: { color: colors.green, fontSize: 12, fontWeight: '700' },
  quickGrid: { flexDirection: 'row', gap: 11, marginBottom: 13 },
  quickCard: { flex: 1, padding: 15, minHeight: 119, backgroundColor: colors.white, borderRadius: 19, borderWidth: 1, borderColor: colors.line },
  quickIcon: { fontSize: 19, marginBottom: 10 },
  quickTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  quickHint: { color: colors.muted, fontSize: 10, marginTop: 4 },
  emergencyBanner: { flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: '#FFF1EC', borderColor: '#F8DDD4', borderWidth: 1, borderRadius: 18, marginBottom: 20 },
  emergencyIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: '#FBE0D8', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  emergencyIconText: { color: colors.red, fontSize: 20, fontWeight: '900' },
  flex: { flex: 1 },
  emergencyTitle: { color: '#713B31', fontSize: 13, fontWeight: '800' },
  emergencySubtitle: { color: '#9B6B62', fontSize: 10, marginTop: 4 },
  arrow: { color: '#B0786D', fontSize: 27, marginLeft: 8, marginRight: 3 },
  doctorCard: { flexDirection: 'row', alignItems: 'center', padding: 13, backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.line, marginBottom: 9 },
  doctorAvatar: { width: 47, height: 47, borderRadius: 17, backgroundColor: '#E3F0ED', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  doctorAvatarText: { color: colors.deepGreen, fontSize: 13, fontWeight: '800' },
  cardTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  doctorSpecialty: { color: colors.green, fontSize: 11, marginTop: 3 },
  doctorMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 7, gap: 6 },
  rating: { color: '#B67B27', fontSize: 10, fontWeight: '700' },
  metaDivider: { color: '#B2C0BC', fontSize: 12 },
  mutedText: { color: colors.muted, fontSize: 10, marginTop: 4, lineHeight: 15 },
  doctorRight: { alignItems: 'flex-end', marginLeft: 7 },
  onlineDot: { width: 7, height: 7, borderRadius: 5, backgroundColor: colors.green, marginBottom: 4 },
  offlineDot: { backgroundColor: '#B9C4C1' },
  onlineLabel: { color: colors.green, fontSize: 9, fontWeight: '700' },
  offlineLabel: { color: colors.muted },
  availabilityAction: { color: colors.muted, fontSize: 9, marginTop: 6 },
  hospitalCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: 17, borderWidth: 1, borderColor: colors.line, padding: 13, marginBottom: 9 },
  hospitalIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.pale, justifyContent: 'center', alignItems: 'center', marginRight: 11 },
  hospitalIconText: { fontSize: 17 },
  distancePill: { backgroundColor: colors.canvas, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 6, marginLeft: 7 },
  distanceText: { color: colors.deepGreen, fontSize: 9, fontWeight: '700' },
  pageIntro: { paddingTop: 13, marginBottom: 19 },
  pageEyebrow: { color: colors.green, fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  pageTitle: { color: colors.ink, fontSize: 29, letterSpacing: -0.8, fontWeight: '800', marginTop: 7 },
  pageSubtitle: { color: colors.muted, fontSize: 12, marginTop: 6, lineHeight: 18 },
  patientCard: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.line, marginBottom: 10 },
  avatar: { width: 47, height: 47, borderRadius: 17, backgroundColor: colors.pale, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  avatarText: { color: colors.deepGreen, fontSize: 13, fontWeight: '800' },
  phoneText: { color: colors.ink, fontSize: 10, marginTop: 9 },
  historyEntry: { borderLeftWidth: 2, borderLeftColor: '#B9DDD1', paddingLeft: 8, marginTop: 10 },
  historyDiagnosis: { color: colors.ink, fontSize: 10, fontWeight: '700' },
  historyButton: { alignSelf: 'flex-start', marginTop: 11 },
  historyButtonText: { color: colors.green, fontSize: 10, fontWeight: '700' },
  infoNote: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#EEF4F2', padding: 13, borderRadius: 14, marginTop: 9 },
  infoNoteIcon: { fontSize: 13 },
  infoNoteText: { color: colors.muted, fontSize: 10, flex: 1 },
  emptyState: { backgroundColor: colors.white, alignItems: 'center', padding: 26, borderRadius: 18, borderWidth: 1, borderColor: colors.line, marginVertical: 6 },
  emptyIcon: { fontSize: 27, marginBottom: 9 },
  searchBox: { minHeight: 51, borderRadius: 15, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, marginBottom: 11 },
  searchIcon: { color: colors.green, fontSize: 25, marginRight: 9 },
  searchInput: { flex: 1, color: colors.ink, fontSize: 12, paddingVertical: 13 },
  recommendation: { backgroundColor: '#E6F3EE', borderRadius: 16, padding: 15, marginBottom: 10 },
  recommendationLabel: { color: colors.green, fontSize: 8, fontWeight: '800', letterSpacing: 1.2 },
  recommendationTitle: { color: colors.deepGreen, fontSize: 16, fontWeight: '800', marginTop: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip: { backgroundColor: colors.white, borderColor: colors.line, borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 9 },
  chipText: { color: colors.deepGreen, fontSize: 10, fontWeight: '600' },
  queueSummary: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F4F0', padding: 15, borderRadius: 17, marginBottom: 13 },
  queueDot: { width: 9, height: 9, borderRadius: 6, backgroundColor: colors.green, marginRight: 11 },
  queueSummaryTitle: { color: colors.deepGreen, fontSize: 13, fontWeight: '800' },
  queueSummaryIcon: { fontSize: 21, marginLeft: 8 },
  appointmentCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, padding: 13, borderRadius: 17, borderWidth: 1, borderColor: colors.line, marginBottom: 9 },
  tokenBadge: { width: 58, height: 55, borderRadius: 14, backgroundColor: colors.pale, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  tokenPrefix: { color: colors.muted, fontSize: 8, fontWeight: '700', letterSpacing: 0.8 },
  tokenNumber: { color: colors.deepGreen, fontSize: 16, fontWeight: '800', marginTop: 2 },
  positionText: { color: colors.green, fontSize: 9, fontWeight: '700', marginTop: 6 },
  closeText: { color: colors.muted, fontSize: 14, paddingHorizontal: 4 },
  availabilityRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: 15, padding: 12, borderWidth: 1, borderColor: colors.line, marginBottom: 8 },
  avatarSmall: { width: 37, height: 37, borderRadius: 13, backgroundColor: colors.pale, justifyContent: 'center', alignItems: 'center', marginRight: 11 },
  statusPill: { fontSize: 9, fontWeight: '700', overflow: 'hidden', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 6 },
  statusAvailable: { color: colors.green, backgroundColor: colors.pale },
  statusUnavailable: { color: colors.muted, backgroundColor: '#F0F2F1' },
  urgentHero: { backgroundColor: '#8E3434', borderRadius: 25, padding: 22, marginBottom: 14 },
  urgentMark: { width: 43, height: 43, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  urgentMarkText: { color: colors.white, fontSize: 26, fontWeight: '800' },
  pageEyebrowLight: { color: '#F4C4BB', fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  urgentTitle: { color: colors.white, fontSize: 29, lineHeight: 33, fontWeight: '800', marginTop: 7, letterSpacing: -0.6 },
  urgentCaption: { color: '#F5D6D1', fontSize: 11, lineHeight: 17, marginTop: 9 },
  emergencyCase: { backgroundColor: colors.white, borderColor: colors.line, borderWidth: 1, borderRadius: 18, padding: 15, marginBottom: 9 },
  emergencyCaseFirst: { borderColor: '#E9B8AD' },
  priorityBadge: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5, marginBottom: 11 },
  priorityCritical: { backgroundColor: '#FBE2DF' },
  prioritySerious: { backgroundColor: '#FFF0D7' },
  priorityUrgent: { backgroundColor: '#EAF3E9' },
  priorityBadgeText: { color: colors.red, fontSize: 8, fontWeight: '800', letterSpacing: 0.7 },
  emergencyPatientName: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  caseFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.line, marginTop: 13, paddingTop: 10 },
  safetyNote: { flexDirection: 'row', backgroundColor: '#F1F4F2', padding: 13, borderRadius: 14, marginTop: 13, gap: 8 },
  safetyIcon: { color: colors.green, fontSize: 13, fontWeight: '800' },
  safetyText: { color: colors.muted, fontSize: 10, lineHeight: 15, flex: 1 },
  bottomBar: { flexDirection: 'row', backgroundColor: colors.white, minHeight: 70, paddingTop: 8, paddingBottom: Platform.OS === 'ios' ? 13 : 7, borderTopWidth: 1, borderTopColor: colors.line, justifyContent: 'space-around' },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  navIconWrap: { minWidth: 43, height: 30, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  navIconActive: { backgroundColor: colors.pale },
  navIconUrgent: { backgroundColor: '#FCEBE7' },
  navIcon: { color: '#8B9C97', fontSize: 19, fontWeight: '700' },
  navIconSelected: { color: colors.green },
  navIconEmergency: { color: colors.red },
  navLabel: { color: '#8B9C97', fontSize: 9, fontWeight: '600', marginTop: 3 },
  navLabelActive: { color: colors.deepGreen, fontWeight: '800' },
  navLabelUrgent: { color: colors.red },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(12,35,30,0.42)' },
  modalSheet: { backgroundColor: colors.canvas, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 21, paddingTop: 11, paddingBottom: Platform.OS === 'ios' ? 30 : 20, maxHeight: '90%' },
  modalHandle: { width: 38, height: 4, borderRadius: 3, backgroundColor: '#D5DFDB', alignSelf: 'center', marginBottom: 17 },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  modalTitle: { color: colors.ink, fontSize: 21, fontWeight: '800' },
  modalSubtitle: { color: colors.muted, fontSize: 11, marginBottom: 16, marginTop: 4 },
  fieldWrap: { marginBottom: 13 },
  fieldLabel: { color: colors.ink, fontSize: 11, fontWeight: '700', marginBottom: 7 },
  input: { minHeight: 47, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 13, paddingHorizontal: 13, color: colors.ink, fontSize: 12 },
  formRow: { flexDirection: 'row', gap: 10 },
  formAge: { width: '25%' },
  formPhone: { flex: 1 },
  formHalf: { flex: 1 },
  doctorChoice: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, padding: 12, borderRadius: 13, borderWidth: 1, borderColor: colors.line, marginTop: 8 },
  doctorChoiceSelected: { borderColor: colors.green, backgroundColor: '#F0F8F5' },
  choiceCheck: { color: colors.green, fontSize: 18, marginLeft: 8 },
  priorityOptions: { flexDirection: 'row', gap: 8, marginBottom: 17 },
  priorityOption: { flex: 1, alignItems: 'center', borderRadius: 12, paddingVertical: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  priorityOptionSelected: { backgroundColor: '#FCEBE7', borderColor: '#E4A69A' },
  priorityOptionText: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  priorityOptionTextSelected: { color: '#9B3939' },
});
