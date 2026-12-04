import fs from "fs";
import path from "path";
import mongoose from "mongoose";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("ERROR: MONGODB_URI is not set. Add it to .env.local or pass it in the environment.");
  process.exit(1);
}

const ResourceSchema = new mongoose.Schema(
  {
    resourceCode: { type: String, required: true, unique: true, uppercase: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    image: { type: String, required: true },
    location: { type: String, required: true },
    totalQuantity: { type: Number, required: true },
    availableQuantity: { type: Number, required: true },
    specifications: { type: String, default: "" },
    usageInstructions: { type: String, default: "" },
    maintenanceNotes: { type: String, default: "" },
    conditionSummary: { type: String, default: "Good" },
    status: { type: String, default: "Available" },
  },
  { timestamps: true }
);

const BookingSchema = new mongoose.Schema(
  {
    bookingReference: { type: String, required: true, unique: true, uppercase: true },
    resource: { type: mongoose.Schema.Types.ObjectId, ref: "Resource", required: true },
    requesterName: { type: String, required: true },
    requesterEmail: { type: String, required: true },
    requesterPhone: { type: String, required: true },
    department: { type: String, default: "Academic Affairs" },
    purpose: { type: String, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    startTime: { type: String, default: "09:00" },
    endTime: { type: String, default: "17:00" },
    quantity: { type: Number, required: true },
    status: { type: String, default: "Pending" },
    managerNotes: { type: String, default: "" },
    issuedQuantity: { type: Number, default: 0 },
    returnedQuantity: { type: Number, default: 0 },
    issuedAt: Date,
    expectedReturnDate: Date,
    actualReturnDate: Date,
  },
  { timestamps: true }
);

const ReturnSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
    resource: { type: mongoose.Schema.Types.ObjectId, ref: "Resource", required: true },
    returnedQuantity: { type: Number, required: true },
    returnDate: { type: Date, default: Date.now },
    condition: { type: String, required: true },
    inspectionNotes: { type: String, default: "" },
    inspectedBy: { type: String, default: "CampusHub Coordinator" },
  },
  { timestamps: true }
);

const UsageHistorySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    resource: { type: mongoose.Schema.Types.ObjectId, ref: "Resource" },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking" },
    returnRecord: { type: mongoose.Schema.Types.ObjectId, ref: "Return" },
    actor: { type: String, default: "CampusHub Admin" },
    referenceCode: String,
    resourceName: String,
    details: { type: String, required: true },
  },
  { timestamps: true }
);

const Resource = mongoose.models.Resource || mongoose.model("Resource", ResourceSchema);
const Booking = mongoose.models.Booking || mongoose.model("Booking", BookingSchema);
const ReturnRecord = mongoose.models.Return || mongoose.model("Return", ReturnSchema);
const UsageHistory = mongoose.models.UsageHistory || mongoose.model("UsageHistory", UsageHistorySchema);

function daysFromNow(offsetDays) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function monthsAgo(m, day = 12) {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - m);
  d.setUTCDate(day);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

const sampleResources = [
  {
    resourceCode: "RES-LAP-101",
    name: "NovaBook Pro Laptop",
    category: "Laptops",
    description:
      "High-performance engineering laptop equipped with 12-core CPU, 32GB unified memory, 1TB NVMe SSD, and pre-installed Docker, Python, and CAD suite.",
    image: "/images/resources/laptop.svg",
    location: "Innovation Block, Tech Counter A1",
    totalQuantity: 10,
    availableQuantity: 8,
    specifications: "16-inch QHD+ Display | 32GB RAM | 1TB SSD | Thunderbolt 4 | Wi-Fi 6E",
    usageInstructions: "Return with 100W GaN USB-C adapter and protective sleeve. Wipe temporary project files before check-in.",
    maintenanceNotes: "BIOS & security patches verified monthly.",
    conditionSummary: "Excellent",
    status: "Available",
  },
  {
    resourceCode: "RES-LAP-102",
    name: "ThinkStation Mobile Rig",
    category: "Laptops",
    description:
      "GPU-accelerated mobile workstation built for ML model training, Blender rendering, and simulation coursework.",
    image: "/images/resources/laptop.svg",
    location: "AI & Data Science Lab, Room 304",
    totalQuantity: 6,
    availableQuantity: 4,
    specifications: "RTX 4070 8GB | 64GB DDR5 | 2TB NVMe | Ubuntu 24.04 & Windows 11 Dual Boot",
    usageInstructions: "Keep cooling vents unobstructed during GPU workloads. Return power brick inside carrying case.",
    maintenanceNotes: "Thermal performance checked quarterly.",
    conditionSummary: "Good",
    status: "Available",
  },
  {
    resourceCode: "RES-CAM-201",
    name: "Canon EOS Camera Kit",
    category: "Cameras",
    description:
      "Full-frame mirrorless photography and 4K video kit with 24-70mm f/2.8 lens, dual batteries, 128GB UHS-II SD cards, and carbon tripod.",
    image: "/images/resources/camera.svg",
    location: "Media Production Studio, Ground Floor",
    totalQuantity: 5,
    availableQuantity: 3,
    specifications: "45MP Full-Frame CMOS | 4K 60fps | 24-70mm Lens | Carbon Fiber Tripod",
    usageInstructions: "Attach lens cap immediately after shoot. Format media card only after backing up footage.",
    maintenanceNotes: "Sensor cleaning completed 2 weeks ago.",
    conditionSummary: "Excellent",
    status: "Available",
  },
  {
    resourceCode: "RES-CAM-202",
    name: "Cinema Studio 4K Camcorder",
    category: "Cameras",
    description:
      "Broadcast-grade 4K camcorder with dual XLR audio inputs, ND filter wheel, and fluid-head studio tripod for campus documentary production.",
    image: "/images/resources/studio.svg",
    location: "Mass Communication Wing, Locker 12",
    totalQuantity: 3,
    availableQuantity: 3,
    specifications: "4K 10-bit 4:2:2 | Dual XLR | Built-in ND Filters | 20x Optical Zoom",
    usageInstructions: "Lock tripod fluid head before transport. Inspect lens hood prior to check-out.",
    maintenanceNotes: "Firmware v3.1 updated.",
    conditionSummary: "Excellent",
    status: "Available",
  },
  {
    resourceCode: "RES-PRJ-301",
    name: "Epson Vision Projector",
    category: "Projectors",
    description:
      "Ultra-bright 4,500-lumen 3LCD laser projector suitable for auditorium seminars, hackathons, and daytime lecture halls.",
    image: "/images/resources/projector.svg",
    location: "Central AV Vault, Admin Block B",
    totalQuantity: 8,
    availableQuantity: 7,
    specifications: "4500 Lumens | 1080p Full HD | Dual HDMI + USB-C | Wireless Screen Mirroring",
    usageInstructions: "Allow 3-minute cool-down cycle before unplugging or packing into travel case.",
    maintenanceNotes: "Air filters cleaned weekly.",
    conditionSummary: "Good",
    status: "Available",
  },
  {
    resourceCode: "RES-LAB-401",
    name: "Digital Electronics Lab Kit",
    category: "Laboratory Equipment",
    description:
      "Portable 4-channel digital storage oscilloscope, logic analyzer, dual bench power supply, and breadboard prototyping case.",
    image: "/images/resources/lab.svg",
    location: "ECE Instrumentation Lab, Floor 2",
    totalQuantity: 12,
    availableQuantity: 10,
    specifications: "100MHz 4-Channel Scope | 1GSa/s | 16-Ch Logic Analyzer | 30V/5A PSU",
    usageInstructions: "Verify probe attenuation switch (1x/10x) before measuring high-voltage rails.",
    maintenanceNotes: "Probe calibration verified.",
    conditionSummary: "Excellent",
    status: "Available",
  },
  {
    resourceCode: "RES-LAB-402",
    name: "Advanced Robotics Kit",
    category: "Laboratory Equipment",
    description:
      "6-DOF programmable desktop robotic arm with vision camera module, LiDAR sensor, and ROS 2 developer controller.",
    image: "/images/resources/robotics.svg",
    location: "Mechatronics & Robotics Arena, Lab 108",
    totalQuantity: 4,
    availableQuantity: 3,
    specifications: "6-DOF Articulated Arm | ROS 2 Humble | Depth Camera | 24V Safety E-Stop",
    usageInstructions: "Always keep emergency stop button within reach when running autonomous trajectories.",
    maintenanceNotes: "Servo torque calibration verified.",
    conditionSummary: "Good",
    status: "Available",
  },
  {
    resourceCode: "RES-RM-501",
    name: "Smart Conference Room",
    category: "Meeting Rooms",
    description:
      "18-seat executive collaboration room with 85-inch 4K interactive display, ceiling beamforming mic array, and acoustic glass walls.",
    image: "/images/resources/room.svg",
    location: "Academic Tower, 4th Floor Suite 402",
    totalQuantity: 2,
    availableQuantity: 2,
    specifications: "18 Capacity | 85\" Interactive Touch Display | 4K PTZ Camera | Acoustic Panels",
    usageInstructions: "Erase smartboard annotations and reset HDMI switch to default after session.",
    maintenanceNotes: "AV rack tested daily.",
    conditionSummary: "Excellent",
    status: "Available",
  },
  {
    resourceCode: "RES-RM-502",
    name: "Innovation Studio Pod B",
    category: "Meeting Rooms",
    description:
      "Soundproof brainstorming pod for project sprints, team standups, and thesis reviews with writable glass walls.",
    image: "/images/resources/room.svg",
    location: "Central Library Mezzanine, Pod B",
    totalQuantity: 3,
    availableQuantity: 2,
    specifications: "8 Capacity | 65\" Cast Display | Whiteboard Glass | Dual Power Towers",
    usageInstructions: "Leave chairs tucked in and return whiteboard markers to tray.",
    maintenanceNotes: "HVAC filter serviced.",
    conditionSummary: "Good",
    status: "Available",
  },
  {
    resourceCode: "RES-AUD-601",
    name: "Wireless Audio System",
    category: "Audio Equipment",
    description:
      "Dual UHF handheld & lavalier wireless microphone system paired with a 12-channel compact digital mixer and 1000W powered PA speaker.",
    image: "/images/resources/audio.svg",
    location: "Auditorium Sound Booth, Hall 1",
    totalQuantity: 6,
    availableQuantity: 6,
    specifications: "1000W Class-D PA | 4x UHF Wireless Mics | 12-Ch Digital Mixer | Bluetooth 5.3",
    usageInstructions: "Turn down master faders before powering off speakers. Remove AA batteries from mics after use.",
    maintenanceNotes: "Frequency scan updated for campus RF band.",
    conditionSummary: "Excellent",
    status: "Available",
  },
  {
    resourceCode: "RES-SPT-701",
    name: "Sports Equipment Set",
    category: "Sports Equipment",
    description:
      "Inter-departmental athletics kit containing match-grade basketballs, badminton rackets, shuttle tubes, agility cones, and digital stopwatch.",
    image: "/images/resources/sports.svg",
    location: "Campus Sports Complex, Equipment Room",
    totalQuantity: 10,
    availableQuantity: 10,
    specifications: "4 Basketballs | 8 Carbon Rackets | 24 Cones | Digital Timer & Mesh Bag",
    usageInstructions: "Check ball pressure and count all cones into mesh bag before return.",
    maintenanceNotes: "Racket grips replaced this semester.",
    conditionSummary: "Good",
    status: "Available",
  },
  {
    resourceCode: "RES-OTH-801",
    name: "Portable Field Power Station",
    category: "Other",
    description:
      "1024Wh LiFePO4 silent portable power station with 1800W AC inverter and solar input for outdoor hackathons and field surveys.",
    image: "/images/resources/power.svg",
    location: "Campus Operations & Logistics Desk",
    totalQuantity: 4,
    availableQuantity: 4,
    specifications: "1024Wh LiFePO4 | 1800W AC Pure Sine | 4x USB-C PD 100W | Solar MPPT",
    usageInstructions: "Do not exceed 1800W continuous draw. Recharge above 50% before storage.",
    maintenanceNotes: "Battery health 99%.",
    conditionSummary: "Excellent",
    status: "Available",
  },
];

async function seed() {
  console.log("Connecting to MongoDB Atlas...");
  await mongoose.connect(MONGODB_URI);
  console.log("Connected! Clearing existing CampusHub collections...");

  await Promise.all([
    UsageHistory.deleteMany({}),
    ReturnRecord.deleteMany({}),
    Booking.deleteMany({}),
    Resource.deleteMany({}),
  ]);

  const createdResources = await Resource.insertMany(sampleResources);
  const byCode = Object.fromEntries(createdResources.map((r) => [r.resourceCode, r]));

  // Log resource creation entries
  await UsageHistory.insertMany(
    createdResources.map((r) => ({
      action: "RESOURCE_CREATED",
      entityType: "Resource",
      resource: r._id,
      actor: "Vidhi Mandaliya",
      referenceCode: r.resourceCode,
      resourceName: r.name,
      details: `Catalogued "${r.name}" (${r.resourceCode}) with ${r.totalQuantity} unit(s) at ${r.location}.`,
      createdAt: monthsAgo(5, 3),
    }))
  );

  const sampleBookingsData = [
    // Overdue Issued booking (2 units of NovaBook Pro Laptop)
    {
      bookingReference: "CHB-26-OVD101",
      resource: byCode["RES-LAP-101"]._id,
      requesterName: "Aarav Patel",
      requesterEmail: "aarav.patel@campushub.edu",
      requesterPhone: "+91 98250 11223",
      department: "Computer Engineering",
      purpose: "Embedded AI capstone demo testing and edge model benchmarking.",
      startDate: daysFromNow(-6),
      endDate: daysFromNow(-2),
      startTime: "09:00",
      endTime: "18:00",
      quantity: 2,
      status: "Issued",
      issuedQuantity: 2,
      returnedQuantity: 0,
      issuedAt: daysFromNow(-6),
      expectedReturnDate: daysFromNow(-2),
      managerNotes: "Approved for senior capstone demo week.",
    },
    // Active Issued booking (2 units of ThinkStation Mobile Rig)
    {
      bookingReference: "CHB-26-ISS204",
      resource: byCode["RES-LAP-102"]._id,
      requesterName: "Meera Nair",
      requesterEmail: "meera.nair@campushub.edu",
      requesterPhone: "+91 98791 44556",
      department: "Data Science Club",
      purpose: "Computer vision workshop dataset training sprint.",
      startDate: daysFromNow(-1),
      endDate: daysFromNow(3),
      startTime: "10:00",
      endTime: "17:00",
      quantity: 2,
      status: "Issued",
      issuedQuantity: 2,
      returnedQuantity: 0,
      issuedAt: daysFromNow(-1),
      expectedReturnDate: daysFromNow(3),
      managerNotes: "Check chargers on return.",
    },
    // Active Issued partial return (2 units Canon EOS Camera Kit, 1 returned? Wait: issued 2, 0 returned -> let's make 2 issued, 1 returned!)
    {
      bookingReference: "CHB-26-CAM305",
      resource: byCode["RES-CAM-201"]._id,
      requesterName: "Rohan Desai",
      requesterEmail: "rohan.desai@campushub.edu",
      requesterPhone: "+91 97240 66778",
      department: "Media & Design Cell",
      purpose: "Annual TechFest promotional film and keynote coverage.",
      startDate: daysFromNow(-2),
      endDate: daysFromNow(2),
      startTime: "08:30",
      endTime: "19:00",
      quantity: 2,
      status: "Issued",
      issuedQuantity: 2,
      returnedQuantity: 0,
      issuedAt: daysFromNow(-2),
      expectedReturnDate: daysFromNow(2),
    },
    // Active Issued booking (Epson Vision Projector - 1 unit, Digital Lab Kit - 2 units, Robotics - 1 unit, Pod B - 1 unit)
    {
      bookingReference: "CHB-26-PRJ401",
      resource: byCode["RES-PRJ-301"]._id,
      requesterName: "Dr. Kavita Shah",
      requesterEmail: "kavita.shah@campushub.edu",
      requesterPhone: "+91 98981 33445",
      department: "Electronics Dept",
      purpose: "Guest symposium on Semiconductor Packaging.",
      startDate: daysFromNow(0),
      endDate: daysFromNow(2),
      startTime: "09:30",
      endTime: "16:30",
      quantity: 1,
      status: "Issued",
      issuedQuantity: 1,
      returnedQuantity: 0,
      issuedAt: daysFromNow(0),
      expectedReturnDate: daysFromNow(2),
    },
    {
      bookingReference: "CHB-26-LAB502",
      resource: byCode["RES-LAB-401"]._id,
      requesterName: "Neha Kulkarni",
      requesterEmail: "neha.k@campushub.edu",
      requesterPhone: "+91 99099 22110",
      department: "ECE Lab",
      purpose: "Signal integrity characterization for IoT sensor node.",
      startDate: daysFromNow(-4),
      endDate: daysFromNow(-1),
      startTime: "11:00",
      endTime: "17:00",
      quantity: 2,
      status: "Issued",
      issuedQuantity: 2,
      returnedQuantity: 0,
      issuedAt: daysFromNow(-4),
      expectedReturnDate: daysFromNow(-1),
    },
    {
      bookingReference: "CHB-26-ROB601",
      resource: byCode["RES-LAB-402"]._id,
      requesterName: "Siddharth Joshi",
      requesterEmail: "siddharth.j@campushub.edu",
      requesterPhone: "+91 98255 77889",
      department: "Robotics Society",
      purpose: "ROS 2 pick-and-place kinematics competition prep.",
      startDate: daysFromNow(0),
      endDate: daysFromNow(4),
      startTime: "13:00",
      endTime: "19:00",
      quantity: 1,
      status: "Issued",
      issuedQuantity: 1,
      returnedQuantity: 0,
      issuedAt: daysFromNow(0),
      expectedReturnDate: daysFromNow(4),
    },
    {
      bookingReference: "CHB-26-POD701",
      resource: byCode["RES-RM-502"]._id,
      requesterName: "Ananya Verma",
      requesterEmail: "ananya.verma@campushub.edu",
      requesterPhone: "+91 98765 43210",
      department: "Product Design",
      purpose: "Design thinking sprint & prototype review.",
      startDate: daysFromNow(0),
      endDate: daysFromNow(1),
      startTime: "10:00",
      endTime: "14:00",
      quantity: 1,
      status: "Issued",
      issuedQuantity: 1,
      returnedQuantity: 0,
      issuedAt: daysFromNow(0),
      expectedReturnDate: daysFromNow(1),
    },
    // Approved upcoming bookings
    {
      bookingReference: "CHB-26-APR801",
      resource: byCode["RES-RM-501"]._id,
      requesterName: "Prof. Vikram Mehta",
      requesterEmail: "vikram.mehta@campushub.edu",
      requesterPhone: "+91 98111 22334",
      department: "Computer Science",
      purpose: "Industry advisory board semester curriculum review.",
      startDate: daysFromNow(2),
      endDate: daysFromNow(2),
      startTime: "10:00",
      endTime: "15:00",
      quantity: 1,
      status: "Approved",
      managerNotes: "Room AV pre-check scheduled at 09:30.",
    },
    {
      bookingReference: "CHB-26-APR802",
      resource: byCode["RES-AUD-601"]._id,
      requesterName: "Ishaan Gupta",
      requesterEmail: "ishaan.g@campushub.edu",
      requesterPhone: "+91 98222 33445",
      department: "Cultural Committee",
      purpose: "Orientation welcome stage sound setup.",
      startDate: daysFromNow(4),
      endDate: daysFromNow(5),
      startTime: "09:00",
      endTime: "20:00",
      quantity: 2,
      status: "Approved",
      managerNotes: "Includes extra AA recharge pack.",
    },
    // Pending requests
    {
      bookingReference: "CHB-26-PND901",
      resource: byCode["RES-CAM-202"]._id,
      requesterName: "Tanvi Rao",
      requesterEmail: "tanvi.rao@campushub.edu",
      requesterPhone: "+91 98333 44556",
      department: "Film & Photography Club",
      purpose: "Short campus documentary filming for inter-college festival.",
      startDate: daysFromNow(3),
      endDate: daysFromNow(5),
      startTime: "09:00",
      endTime: "18:00",
      quantity: 1,
      status: "Pending",
    },
    {
      bookingReference: "CHB-26-PND902",
      resource: byCode["RES-SPT-701"]._id,
      requesterName: "Karan Malhotra",
      requesterEmail: "karan.m@campushub.edu",
      requesterPhone: "+91 98444 55667",
      department: "Athletics Council",
      purpose: "Inter-hostel basketball and badminton qualifiers.",
      startDate: daysFromNow(5),
      endDate: daysFromNow(6),
      startTime: "07:00",
      endTime: "19:00",
      quantity: 3,
      status: "Pending",
    },
    {
      bookingReference: "CHB-26-PND903",
      resource: byCode["RES-OTH-801"]._id,
      requesterName: "Devansh Trivedi",
      requesterEmail: "devansh.t@campushub.edu",
      requesterPhone: "+91 98555 66778",
      department: "Solar Rover Team",
      purpose: "Outdoor telemetry station power backup during track trials.",
      startDate: daysFromNow(6),
      endDate: daysFromNow(7),
      startTime: "08:00",
      endTime: "17:00",
      quantity: 2,
      status: "Pending",
    },
    // Historical Completed bookings over last 5 months (populates 6-month analytics chart!)
    {
      bookingReference: "CHB-26-CMP001",
      resource: byCode["RES-LAP-101"]._id,
      requesterName: "Priya Sharma",
      requesterEmail: "priya.sharma@campushub.edu",
      requesterPhone: "+91 98100 11001",
      department: "Computer Science",
      purpose: "Cloud computing hackathon cluster prototyping.",
      startDate: monthsAgo(4, 10),
      endDate: monthsAgo(4, 13),
      startTime: "09:00",
      endTime: "17:00",
      quantity: 3,
      status: "Completed",
      issuedQuantity: 3,
      returnedQuantity: 3,
      issuedAt: monthsAgo(4, 10),
      expectedReturnDate: monthsAgo(4, 13),
      actualReturnDate: monthsAgo(4, 13),
    },
    {
      bookingReference: "CHB-26-CMP002",
      resource: byCode["RES-PRJ-301"]._id,
      requesterName: "Aditya Kapoor",
      requesterEmail: "aditya.k@campushub.edu",
      requesterPhone: "+91 98100 22002",
      department: "Management Studies",
      purpose: "Case competition finals presentation.",
      startDate: monthsAgo(3, 15),
      endDate: monthsAgo(3, 16),
      startTime: "10:00",
      endTime: "16:00",
      quantity: 2,
      status: "Completed",
      issuedQuantity: 2,
      returnedQuantity: 2,
      issuedAt: monthsAgo(3, 15),
      expectedReturnDate: monthsAgo(3, 16),
      actualReturnDate: monthsAgo(3, 16),
    },
    {
      bookingReference: "CHB-26-CMP003",
      resource: byCode["RES-CAM-201"]._id,
      requesterName: "Simran Kaur",
      requesterEmail: "simran.kaur@campushub.edu",
      requesterPhone: "+91 98100 33003",
      department: "Alumni Relations",
      purpose: "Convocation portrait photography booth.",
      startDate: monthsAgo(2, 18),
      endDate: monthsAgo(2, 20),
      startTime: "08:00",
      endTime: "18:00",
      quantity: 2,
      status: "Completed",
      issuedQuantity: 2,
      returnedQuantity: 2,
      issuedAt: monthsAgo(2, 18),
      expectedReturnDate: monthsAgo(2, 20),
      actualReturnDate: monthsAgo(2, 20),
    },
    {
      bookingReference: "CHB-26-CMP004",
      resource: byCode["RES-AUD-601"]._id,
      requesterName: "Nikhil Bansal",
      requesterEmail: "nikhil.b@campushub.edu",
      requesterPhone: "+91 98100 44004",
      department: "Debate Society",
      purpose: "Parliamentary debate championship.",
      startDate: monthsAgo(1, 8),
      endDate: monthsAgo(1, 10),
      startTime: "09:00",
      endTime: "19:00",
      quantity: 2,
      status: "Completed",
      issuedQuantity: 2,
      returnedQuantity: 2,
      issuedAt: monthsAgo(1, 8),
      expectedReturnDate: monthsAgo(1, 10),
      actualReturnDate: monthsAgo(1, 10),
    },
    {
      bookingReference: "CHB-26-REJ005",
      resource: byCode["RES-LAB-402"]._id,
      requesterName: "Harshvardhan Roy",
      requesterEmail: "harsh.roy@campushub.edu",
      requesterPhone: "+91 98100 55005",
      department: "Mechanical Engg",
      purpose: "Off-campus exhibition transport.",
      startDate: monthsAgo(1, 21),
      endDate: monthsAgo(1, 23),
      startTime: "09:00",
      endTime: "17:00",
      quantity: 2,
      status: "Rejected",
      managerNotes: "Robotic arms are restricted to on-campus lab zones.",
    },
    {
      bookingReference: "CHB-26-CAN006",
      resource: byCode["RES-RM-501"]._id,
      requesterName: "Sneha Iyer",
      requesterEmail: "sneha.iyer@campushub.edu",
      requesterPhone: "+91 98100 66006",
      department: "Placement Cell",
      purpose: "Pre-placement mock panel.",
      startDate: monthsAgo(2, 5),
      endDate: monthsAgo(2, 5),
      startTime: "14:00",
      endTime: "17:00",
      quantity: 1,
      status: "Cancelled",
      managerNotes: "Rescheduled by organizer.",
    },
  ];

  const createdBookings = await Booking.insertMany(sampleBookingsData);
  const bookingByRef = Object.fromEntries(createdBookings.map((b) => [b.bookingReference, b]));

  // Create Return records for Completed bookings
  const completedRefs = ["CHB-26-CMP001", "CHB-26-CMP002", "CHB-26-CMP003", "CHB-26-CMP004"];
  const returnConditions = ["Excellent", "Good", "Excellent", "Good"];
  const returnNotes = [
    "All 3 NovaBook Pro units, chargers, and sleeves inspected and verified.",
    "Projector lamp hours logged; remote and HDMI cables intact.",
    "Camera sensors spotless; both lenses and SD cards accounted for.",
    "Microphones sanitized and batteries removed for storage.",
  ];

  const createdReturns = await ReturnRecord.insertMany(
    completedRefs.map((ref, idx) => {
      const b = bookingByRef[ref];
      return {
        booking: b._id,
        resource: b.resource,
        returnedQuantity: b.returnedQuantity,
        returnDate: b.actualReturnDate || new Date(),
        condition: returnConditions[idx],
        inspectionNotes: returnNotes[idx],
        inspectedBy: "Vidhi Mandaliya",
      };
    })
  );

  // Add rich chronological UsageHistory entries
  const historyEntries = [];
  for (const b of createdBookings) {
    const resObj = createdResources.find((r) => String(r._id) === String(b.resource));
    historyEntries.push({
      action: "BOOKING_CREATED",
      entityType: "Booking",
      resource: b.resource,
      booking: b._id,
      actor: b.requesterName,
      referenceCode: b.bookingReference,
      resourceName: resObj?.name || "",
      details: `${b.requesterName} (${b.department}) requested ${b.quantity} unit(s) of "${resObj?.name}".`,
      createdAt: b.startDate,
    });

    if (["Approved", "Issued", "Completed"].includes(b.status)) {
      historyEntries.push({
        action: "BOOKING_APPROVED",
        entityType: "Booking",
        resource: b.resource,
        booking: b._id,
        actor: "Vidhi Mandaliya",
        referenceCode: b.bookingReference,
        resourceName: resObj?.name || "",
        details: `Approved ${b.bookingReference} for ${b.requesterName}.`,
        createdAt: b.startDate,
      });
    }

    if (["Issued", "Completed"].includes(b.status)) {
      historyEntries.push({
        action: "RESOURCE_ISSUED",
        entityType: "Booking",
        resource: b.resource,
        booking: b._id,
        actor: "Vidhi Mandaliya",
        referenceCode: b.bookingReference,
        resourceName: resObj?.name || "",
        details: `Issued ${b.issuedQuantity} unit(s) of "${resObj?.name}" to ${b.requesterName}.`,
        createdAt: b.issuedAt || b.startDate,
      });
    }

    if (b.status === "Rejected") {
      historyEntries.push({
        action: "BOOKING_REJECTED",
        entityType: "Booking",
        resource: b.resource,
        booking: b._id,
        actor: "Vidhi Mandaliya",
        referenceCode: b.bookingReference,
        resourceName: resObj?.name || "",
        details: `Rejected ${b.bookingReference}: ${b.managerNotes || "Policy restriction."}`,
        createdAt: b.startDate,
      });
    }

    if (b.status === "Cancelled") {
      historyEntries.push({
        action: "BOOKING_CANCELLED",
        entityType: "Booking",
        resource: b.resource,
        booking: b._id,
        actor: b.requesterName,
        referenceCode: b.bookingReference,
        resourceName: resObj?.name || "",
        details: `Booking ${b.bookingReference} cancelled by requester.`,
        createdAt: b.startDate,
      });
    }
  }

  for (const ret of createdReturns) {
    const b = createdBookings.find((bk) => String(bk._id) === String(ret.booking));
    const resObj = createdResources.find((r) => String(r._id) === String(ret.resource));
    historyEntries.push({
      action: "RESOURCE_RETURNED",
      entityType: "Return",
      resource: ret.resource,
      booking: ret.booking,
      returnRecord: ret._id,
      actor: ret.inspectedBy,
      referenceCode: b?.bookingReference,
      resourceName: resObj?.name || "",
      details: `Full return of ${ret.returnedQuantity} unit(s) of "${resObj?.name}" (${b?.bookingReference}) — Condition: ${ret.condition}.`,
      createdAt: ret.returnDate,
    });
  }

  await UsageHistory.insertMany(historyEntries);

  console.log(
    `Seeded ${createdResources.length} resources, ${createdBookings.length} bookings, ${createdReturns.length} returns, and ${historyEntries.length + createdResources.length} audit logs.`
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
