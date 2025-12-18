// scripts/seedFirestore.js

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";

const admin = require("firebase-admin");

admin.initializeApp({
  projectId: "installerapp-cd13c",
});

const auth = admin.auth();
const db = admin.firestore();

async function getOrCreateUser({ email, password, displayName }) {
  try {
    const user = await auth.getUserByEmail(email);
    console.log(`✅ Auth user exists: ${email} → ${user.uid}`);
    return user;
  } catch {
    const user = await auth.createUser({
      email,
      password,
      displayName,
    });
    console.log(`🆕 Auth user created: ${email} → ${user.uid}`);
    return user;
  }
}

async function seed() {
  console.log("🌱 Seeding Firestore + Auth emulators...");

  // --------------------
  // AUTH USERS
  // --------------------

  const installerUser = await getOrCreateUser({
    email: "john@test.com",
    password: "anything", // emulator-only
    displayName: "John Installer",
  });

  const adminUser = await getOrCreateUser({
    email: "admin@test.com",
    password: "anything", // emulator-only
    displayName: "Admin User",
  });

  const installerId = installerUser.uid;
  const adminId = adminUser.uid;

  // --------------------
  // INSTALLER PROFILE
  // --------------------

  await db.collection("installers").doc(installerId).set(
    {
      name: "John Installer",
      email: "john@test.com",
      role: "installer",
      createdAt: new Date(),
    },
    { merge: true }
  );

  // --------------------
  // ADMIN PROFILE
  // --------------------

  await db.collection("admins").doc(adminId).set(
    {
      name: "Admin User",
      email: "admin@test.com",
      role: "admin",
      createdAt: new Date(),
    },
    { merge: true }
  );

  // --------------------
  // JOB
  // --------------------

  const jobRef = db.collection("jobs").doc("job_001");

await jobRef.set(
  {
    jobReference: "JOB-001",
    clientId: "client_001",
    jobTypeId: "jobtype_ev_charger",
    templateId: "template_ev_charger",

    clientName: "ABC Properties",
    address: "123 Main St, London",
    notes: "Initial install",

    assignedInstallerIds: [installerId],

    status: "assigned",
    locked: false,

    // ✅ APPROVAL FIELDS
    approved: false,
    approvedAt: null,
    approvedByAdminId: null,

    createdAt: new Date(),
    updatedAt: new Date(),
  },
  { merge: true }
);

  // --------------------
  // CHECKLIST ITEMS (RERUN SAFE)
  // --------------------

  const checklistItems = [
    {
      label: "Consumer Unit photo",
      type: "photo",
      section: "before",
      mandatory: true,
      order: 1,
    },
    {
      label: "Install location",
      type: "text",
      section: "before",
      mandatory: true,
      order: 2,
    },
    {
      label: "Finished installation photo",
      type: "photo",
      section: "after",
      mandatory: true,
      order: 1,
    },
  ];

  const checklistRef = jobRef.collection("checklistItems");

  const existing = await checklistRef.get();
  for (const doc of existing.docs) {
    await doc.ref.delete();
  }

for (const item of checklistItems) {
  await jobRef.collection("checklistItems").add({
    jobId: "job_001",
    templateItemId: "template_" + item.order,
    label: item.label,
    type: item.type,
    section: item.section,
    mandatory: item.mandatory,
    order: item.order,
    textValue: "",
    photoIds: [],
    completed: false,
    isManualAdded: false,
    createdAt: new Date(),
    updatedAt: new Date()
  });
}

  console.log("✅ Seeding complete");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Seed failed", err);
    process.exit(1);
  });
