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
  console.error("ERROR: MONGODB_URI is missing in .env.local");
  process.exit(1);
}

const ResourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    image: { type: String, required: true },
    location: { type: String, required: true },
    quantity: { type: Number, required: true },
    availabilityStatus: { type: String, default: "Available" },
  },
  { timestamps: true }
);

const BookingSchema = new mongoose.Schema(
  {
    resource: { type: mongoose.Schema.Types.ObjectId, ref: "Resource", required: true },
    studentName: { type: String, required: true },
    quantity: { type: Number, default: 1 },
    bookingDate: { type: Date, required: true },
    returnDate: { type: Date, required: true },
    purpose: { type: String, required: true },
    status: { type: String, default: "Pending" },
  },
  { timestamps: true }
);

const Resource = mongoose.models.Resource || mongoose.model("Resource", ResourceSchema);
const Booking = mongoose.models.Booking || mongoose.model("Booking", BookingSchema);

function addDays(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(0, 0, 0, 0);
  return d;
}

const sampleResources = [
  {
    name: "Dell Inspiron Laptop",
    category: "Laptops",
    description:
      "15.6-inch student workstation with Intel Core i7, 16GB RAM, 512GB SSD, and pre-installed programming tools.",
    image: "/images/resources/laptop.svg",
    location: "Computer Science Lab 101",
    quantity: 8,
    availabilityStatus: "Available",
  },
  {
    name: "Canon DSLR Camera",
    category: "Cameras",
    description:
      "24MP DSLR camera kit with 18-55mm lens, extra battery, memory card, and carry bag for college events.",
    image: "/images/resources/camera.svg",
    location: "Media & Photography Club Room",
    quantity: 4,
    availabilityStatus: "Available",
  },
  {
    name: "Epson Projector",
    category: "Projectors",
    description:
      "Full HD classroom and seminar projector with HDMI cable, VGA adapter, and remote control.",
    image: "/images/resources/projector.svg",
    location: "AV Equipment Store, Block A",
    quantity: 5,
    availabilityStatus: "Available",
  },
  {
    name: "Electronics Lab Kit",
    category: "Laboratory Equipment",
    description:
      "Portable electronics toolkit with breadboard, digital multimeter, oscilloscope probes, and resistor set.",
    image: "/images/resources/lab.svg",
    location: "Electronics Engineering Lab 204",
    quantity: 10,
    availabilityStatus: "Available",
  },
  {
    name: "Conference Room A",
    category: "Meeting Rooms",
    description:
      "12-seater team discussion room equipped with whiteboard, smart TV display, and power outlets.",
    image: "/images/resources/room.svg",
    location: "Academic Block, 2nd Floor",
    quantity: 1,
    availabilityStatus: "Limited",
  },
  {
    name: "Sports Equipment Kit",
    category: "Sports Equipment",
    description:
      "Complete sports kit containing basketballs, badminton rackets, shuttlecocks, cones, and stopwatch.",
    image: "/images/resources/sports.svg",
    location: "College Sports Complex",
    quantity: 6,
    availabilityStatus: "Available",
  },
];

async function seed() {
  console.log("Connecting to MongoDB Atlas...");
  await mongoose.connect(MONGODB_URI);

  // Drop stale indexes from previous schema versions and clear collections
  await Promise.all([
    Booking.collection.drop().catch(() => {}),
    Resource.collection.drop().catch(() => {}),
    mongoose.connection.collection("returns").drop().catch(() => {}),
    mongoose.connection.collection("usagehistories").drop().catch(() => {}),
  ]);

  const createdResources = await Resource.insertMany(sampleResources);

  const sampleBookings = [
    {
      resource: createdResources[0]._id,
      studentName: "Aarav Patel",
      quantity: 2,
      bookingDate: addDays(1),
      returnDate: addDays(3),
      purpose: "Final year project presentation practice and testing.",
      status: "Pending",
    },
    {
      resource: createdResources[1]._id,
      studentName: "Riya Sharma",
      quantity: 1,
      bookingDate: addDays(2),
      returnDate: addDays(4),
      purpose: "College annual cultural fest photography coverage.",
      status: "Approved",
    },
    {
      resource: createdResources[2]._id,
      studentName: "Karan Mehta",
      quantity: 1,
      bookingDate: addDays(1),
      returnDate: addDays(2),
      purpose: "Technical seminar in Lecture Hall 3.",
      status: "Pending",
    },
    {
      resource: createdResources[3]._id,
      studentName: "Neha Desai",
      quantity: 3,
      bookingDate: addDays(-5),
      returnDate: addDays(-2),
      purpose: "IoT circuit prototyping assignment.",
      status: "Completed",
    },
    {
      resource: createdResources[4]._id,
      studentName: "Devansh Joshi",
      quantity: 1,
      bookingDate: addDays(3),
      returnDate: addDays(3),
      purpose: "Hackathon team planning meeting.",
      status: "Approved",
    },
    {
      resource: createdResources[5]._id,
      studentName: "Priya Nair",
      quantity: 2,
      bookingDate: addDays(-3),
      returnDate: addDays(-1),
      purpose: "Inter-department badminton practice.",
      status: "Cancelled",
    },
  ];

  await Booking.insertMany(sampleBookings);
  console.log(
    `Seeded ${createdResources.length} resources and ${sampleBookings.length} sample bookings.`
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
