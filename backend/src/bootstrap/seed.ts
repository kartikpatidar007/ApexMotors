import type { Core } from '@strapi/strapi';

const AUTHENTICATED_ACTIONS = [
  'plugin::users-permissions.user.me',
  'plugin::upload.content-api.upload',
  'plugin::upload.content-api.find',
  'api::partner-dealer.partner-dealer.find',
  'api::partner-dealer.partner-dealer.create',
  'api::vehicle.vehicle.findAdmin',
  'api::vehicle.vehicle.findOneAdmin',
  'api::vehicle.vehicle.createAdmin',
  'api::vehicle.vehicle.updateAdmin',
  'api::vehicle.vehicle.deleteAdmin',
  'api::vehicle-expense.vehicle-expense.list',
  'api::vehicle-expense.vehicle-expense.createExpense',
  'api::vehicle-expense.vehicle-expense.updateExpense',
  'api::vehicle-expense.vehicle-expense.deleteExpense',
  'api::enquiry.enquiry.list',
  'api::enquiry.enquiry.updateEnquiry',
  'api::enquiry.enquiry.deleteEnquiry',
  'api::test-drive.test-drive.list',
  'api::test-drive.test-drive.updateBooking',
  'api::test-drive.test-drive.deleteBooking',
  'api::reservation.reservation.list',
  'api::reservation.reservation.updateReservation',
  'api::payment.payment.list',
  'api::payment.payment.recordPayment',
  'api::sale.sale.list',
  'api::sale.sale.findOneSale',
  'api::sale.sale.completeSale',
  'api::sale.sale.cancelSale',
  'api::report.report.overview',
  'api::report.report.exportSalesCsv',
  'api::staff.staff.listUsers',
  'api::staff.staff.createUser',
  'api::staff.staff.updateUser',
  'api::site-setting.site-setting.upsertSetting',
  'api::home-page.home-page.upsertHomePage',
  'api::cms-article.cms-article.listAdmin',
  'api::cms-article.cms-article.createArticle',
  'api::cms-article.cms-article.updateArticle',
  'api::cms-article.cms-article.deleteArticle',
  'api::customer.customer.list',
  'api::customer.customer.createCustomer',
  'api::customer.customer.updateCustomer',
  'api::cms-page.cms-page.listAdmin',
  'api::cms-page.cms-page.createPage',
  'api::cms-page.cms-page.updatePage',
  'api::cms-page.cms-page.deletePage',
  'api::cms-redirect.cms-redirect.listAdmin',
  'api::cms-redirect.cms-redirect.createRedirect',
  'api::cms-redirect.cms-redirect.deleteRedirect',
];

export async function syncAuthenticatedPermissions(strapi: Core.Strapi) {
  const authRole = await strapi.db.query('plugin::users-permissions.role').findOne({
    where: { type: 'authenticated' },
  });
  if (!authRole) return;

  const existingPerms = await strapi.db.query('plugin::users-permissions.permission').findMany({
    where: { role: authRole.id },
  });
  const existingActionSet = new Set(existingPerms.map((p: any) => p.action));

  for (const action of AUTHENTICATED_ACTIONS) {
    if (!existingActionSet.has(action)) {
      await strapi.db.query('plugin::users-permissions.permission').create({
        data: {
          action,
          role: authRole.id,
        },
      });
    }
  }

  // Ensure Strapi's built-in public registration setting stays disabled unless explicitly opted in
  if (process.env.ALLOW_PUBLIC_REGISTRATION !== 'true') {
    const pluginStore = strapi.store({ type: 'plugin', name: 'users-permissions' });
    const advanced = (await pluginStore.get({ key: 'advanced' })) as Record<string, any> | null;
    if (advanced && advanced.allow_register !== false) {
      await pluginStore.set({
        key: 'advanced',
        value: {
          ...advanced,
          allow_register: false,
        },
      });
    }
  }
}

export async function seedDealershipData(strapi: Core.Strapi) {
  const authRole = await strapi.db.query('plugin::users-permissions.role').findOne({
    where: { type: 'authenticated' },
  });

  // 1. Seed Staff Users if none exist
  const existingUsersCount = await strapi.db.query('plugin::users-permissions.user').count();
  let ownerUser: any = null;
  let salesUser: any = null;

  if (existingUsersCount === 0 && authRole) {
    const userService = strapi.plugin('users-permissions').service('user');
    const defaultPassword = process.env.STAFF_SEED_PASSWORD || 'ApexStaff2026!';

    ownerUser = await userService.add({
      username: 'owner',
      email: 'owner@apexmotors.example.com',
      password: defaultPassword,
      fullName: 'Marcus Vance',
      phone: '+61 412 100 100',
      department: 'Executive',
      staffRole: 'owner',
      isActiveStaff: true,
      confirmed: true,
      blocked: false,
      provider: 'local',
      role: authRole.id,
    });

    salesUser = await userService.add({
      username: 'salesmanager',
      email: 'sales@apexmotors.example.com',
      password: defaultPassword,
      fullName: 'Elena Rostova',
      phone: '+61 412 200 200',
      department: 'Sales',
      staffRole: 'sales_manager',
      isActiveStaff: true,
      confirmed: true,
      blocked: false,
      provider: 'local',
      role: authRole.id,
    });

    await userService.add({
      username: 'inventorymgr',
      email: 'inventory@apexmotors.example.com',
      password: defaultPassword,
      fullName: 'Liam Chen',
      phone: '+61 412 300 300',
      department: 'Acquisitions & Prep',
      staffRole: 'inventory_manager',
      isActiveStaff: true,
      confirmed: true,
      blocked: false,
      provider: 'local',
      role: authRole.id,
    });

    await userService.add({
      username: 'accountant',
      email: 'finance@apexmotors.example.com',
      password: defaultPassword,
      fullName: 'Sophia Patel',
      phone: '+61 412 400 400',
      department: 'Finance & Accounting',
      staffRole: 'accountant',
      isActiveStaff: true,
      confirmed: true,
      blocked: false,
      provider: 'local',
      role: authRole.id,
    });
  } else {
    ownerUser = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { staffRole: 'owner' },
    });
    salesUser = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { staffRole: 'sales_manager' },
    });
  }

  // 2. Seed CMS Site Setting & Home Page
  const existingSetting = await strapi.documents('api::site-setting.site-setting').findFirst({});
  if (!existingSetting) {
    await strapi.documents('api::site-setting.site-setting').create({
      data: {
        dealershipName: 'Apex Motors',
        tagline: 'Curated Pre-Owned & Prestige Vehicles',
        phone: '+61 2 9000 4500',
        whatsappNumber: '61290004500',
        smsNumber: '+61 2 9000 4500',
        supportHours: '8 AM - 10 PM',
        googleMapsUrl: 'https://maps.google.com/?q=420+Parramatta+Road+Burwood+NSW+2134',
        email: 'concierge@apexmotors.example.com',
        address: '420 Parramatta Road, Burwood NSW 2134, Australia',
        businessHours: [
          { day: 'Monday - Friday', hours: '8:30 AM - 6:00 PM' },
          { day: 'Saturday', hours: '9:00 AM - 5:00 PM' },
          { day: 'Sunday', hours: '10:00 AM - 4:00 PM' },
        ],
        navigationLinks: [
          { label: 'Showroom', href: '/vehicles' },
          { label: 'Services', href: '/services' },
          { label: 'Finance', href: '/financing' },
          { label: 'Guides', href: '/blog' },
          { label: '150-Point Standard', href: '/about' },
          { label: 'Contact', href: '/contact' },
        ],
        socialLinks: {
          instagram: 'https://instagram.com',
          linkedin: 'https://linkedin.com',
          youtube: 'https://youtube.com',
        },
        defaultDepositAmount: 500,
        currency: 'AUD',
        seoTitle: 'Apex Motors | Certified Pre-Owned & Prestige Automotive Showroom',
        seoDescription:
          'Browse 150-point inspected, company-owned prestige and late-model vehicles with transparent pricing, instant test-drive booking, and refundable reservation holds.',
      },
    });
  }

  const existingHome = await strapi.documents('api::home-page.home-page').findFirst({});
  if (!existingHome) {
    await strapi.documents('api::home-page.home-page').create({
      data: {
        heroBadge: '150-Point Workshop Certified',
        heroTitle: 'Transparent Car Buying, Built Around Trust.',
        heroSubtitle:
          'Every vehicle in our showroom is company-owned, independently inspected, and presented with clear fixed pricing and flexible finance.',
        heroPrimaryCtaLabel: 'Explore Showroom',
        heroSecondaryCtaLabel: 'Book a Test Drive',
        heroImageUrl:
          'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1800&q=85',
        trustPillars: [
          {
            title: '100% Company-Owned Stock',
            description:
              'We buy, recondition, and stand behind every single car in our showroom—never unvetted listings.',
            icon: 'ShieldCheck',
          },
          {
            title: '150-Point Mechanical Audit',
            description:
              'Full diagnostics, roadworthy certification, and verified service history before any car hits the floor.',
            icon: 'Wrench',
          },
          {
            title: '48-Hour Refundable Hold',
            description:
              'Reserve any available vehicle online with a \$500 refundable Stripe deposit while you inspect and test drive.',
            icon: 'Lock',
          },
          {
            title: 'Tailored Finance & Trade-Ins',
            description:
              'Fast pre-approval estimates and fair market valuations for your existing vehicle.',
            icon: 'Calculator',
          },
        ],
        aboutSectionTitle: 'A Modern Showroom Without the Guesswork',
        aboutSectionBody:
          'Inspired by Australia’s finest digital-first dealerships, Apex Motors combines transparent haggle-free pricing with a boutique indoor showroom experience. From first online enquiry to handover day, every step is tracked and clear.',
        financingHeadline: 'Flexible Dealership Finance',
        financingBody:
          'Compare indicative weekly repayments on every vehicle page and submit a no-obligation finance enquiry in under 60 seconds.',
        testimonials: [
          {
            name: 'Daniel K.',
            role: 'Verified Buyer',
            vehicle: '2023 Porsche Macan S',
            quote:
              'Placed the \$500 hold on Friday night, test drove Saturday morning, and drove home Tuesday. Zero pressure and immaculate preparation.',
            rating: 5,
          },
          {
            name: 'Rachel & Tom M.',
            role: 'Verified Buyers',
            vehicle: '2024 Tesla Model Y Performance',
            quote:
              'Every service record and inspection item was ready before we arrived. Best dealership experience we have ever had.',
            rating: 5,
          },
          {
            name: 'Sanjay R.',
            role: 'Verified Buyer',
            vehicle: '2023 BMW M340i xDrive',
            quote:
              'Fair trade-in valuation on my old sedan and seamless bank transfer settlement.',
            rating: 5,
          },
        ],
        faqs: [
          {
            question: 'How does the online vehicle reservation deposit work?',
            answer:
              'Placing a refundable \$500 deposit via Stripe immediately places a 48-hour hold on the vehicle so no other buyer can purchase it while you arrange your inspection or test drive. If you decide not to proceed, the deposit is refunded in full.',
          },
          {
            question: 'Are all vehicles inspected before being listed?',
            answer:
              'Yes. Every vehicle completes a 150-point mechanical, structural, and electrical inspection plus full detailing before moving into Available showroom status.',
          },
          {
            question: 'Do you accept trade-ins?',
            answer:
              'Yes! Submit your current vehicle details via any enquiry form and our appraisal specialist will provide an indicative valuation.',
          },
        ],
      },
    });
  }

  // 3. Seed Primary Partner Entity (Phase 2 multi-vendor ready)
  let primaryPartner = await strapi.documents('api::partner-dealer.partner-dealer').findFirst({
    filters: { isPrimaryCompany: true },
  });
  if (!primaryPartner) {
    primaryPartner = await strapi.documents('api::partner-dealer.partner-dealer').create({
      data: {
        name: 'Apex Motors Pty Ltd (Company Inventory)',
        code: 'APEX-PRIMARY',
        contactEmail: 'concierge@apexmotors.example.com',
        phone: '+61 2 9000 4500',
        commissionRate: 0,
        isActive: true,
        isPrimaryCompany: true,
      },
    });
  }

  // 4. Seed Vehicles & Financial Data if empty
  const sampleInteriorImages = [
    'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1400&q=85',
  ];

  const defaultVideosForVehicle = (poster: string) => [
    {
      title: 'Walkaround 360',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
      thumbnailUrl: poster,
    },
    {
      title: 'Inside Front',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      thumbnailUrl: sampleInteriorImages[1],
    },
    {
      title: 'Inside Rear',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      thumbnailUrl: sampleInteriorImages[2],
    },
    {
      title: 'Engine Bay & Tyres',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  const vehicleCount = await strapi.documents('api::vehicle.vehicle').count({});
  if (vehicleCount > 0) {
    // Non-destructive backfill so existing vehicles get categorized exterior/interior/videos if not yet set
    const existingVehicles = await strapi.documents('api::vehicle.vehicle').findMany({ limit: 100 });
    for (const ev of existingVehicles) {
      if (!ev.exteriorImages && !ev.interiorImages && !ev.videos) {
        const poster =
          ev.primaryImageUrl ||
          'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=85';
        const ext = Array.from(
          new Set([poster, ...(Array.isArray(ev.galleryUrls) ? ev.galleryUrls : [])])
        );
        await strapi.documents('api::vehicle.vehicle').update({
          documentId: ev.documentId,
          data: {
            exteriorImages: ext,
            interiorImages: sampleInteriorImages.slice(1),
            videos: defaultVideosForVehicle(poster),
          } as any,
        });
      }
    }
    return;
  }

  const seedVehicles = [
    {
      title: '2023 Porsche Macan S AWD',
      slug: '2023-porsche-macan-s-awd-apx-001',
      stockNumber: 'APX-2026-001',
      vin: 'WP1ZZZ95ZPLB40111',
      make: 'Porsche',
      model: 'Macan',
      trim: 'S Twin-Turbo V6',
      year: 2023,
      price: 118900,
      originalPrice: 124500,
      mileage: 14200,
      fuelType: 'petrol',
      transmission: 'dct',
      drivetrain: 'awd',
      bodyType: 'suv',
      exteriorColor: 'Volcano Grey Metallic',
      interiorColor: 'Black Leather',
      engine: '2.9L Twin-Turbo V6',
      horsepower: 375,
      doors: 5,
      seats: 5,
      condition: 'certified_pre_owned',
      status: 'available',
      isFeatured: true,
      location: 'Burwood Flagship Showroom',
      shortDescription:
        'One-owner Volcano Grey Macan S with Chrono Package, Panoramic Sunroof, and full Porsche Centre logbooks.',
      description:
        'Presented in Volcano Grey Metallic with full Black Leather trim, this 2023 Porsche Macan S combines everyday versatility with twin-turbo V6 performance. Features 21-inch RS Spyder Design wheels, adaptive air suspension, BOSE Surround Sound, and balance of factory warranty.',
      features: [
        'Sport Chrono Package',
        'Panoramic Glass Sunroof',
        'BOSE Surround Sound System',
        'Adaptive Air Suspension (PASM)',
        '21" RS Spyder Design Wheels',
        '360-Degree Surround Camera',
        'Apple CarPlay & Wireless Charging',
        'Heated & Ventilated Front Seats',
      ],
      inspectionSummary: {
        overallScore: '98 / 100',
        certifiedDate: '2026-11-20',
        highlights: [
          'Zero accident or hail history (PPSR clear)',
          'Brake pads 85% remaining front & rear',
          'Full Porsche authorized service history',
        ],
      },
      primaryImageUrl:
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85',
      galleryUrls: [
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85',
        'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=1400&q=85',
      ],
      acquisitionCost: 103500,
      acquisitionDate: '2026-11-10',
      acquisitionSource: 'Private Direct Purchase',
      reconditioningBudget: 2500,
      reservationDepositAmount: 500,
    },
    {
      title: '2024 Tesla Model Y Performance AWD',
      slug: '2024-tesla-model-y-performance-apx-002',
      stockNumber: 'APX-2026-002',
      vin: 'LRWYGCFS5RC088222',
      make: 'Tesla',
      model: 'Model Y',
      trim: 'Performance Dual Motor',
      year: 2024,
      price: 74900,
      originalPrice: 79900,
      mileage: 8900,
      fuelType: 'electric',
      transmission: 'automatic',
      drivetrain: 'awd',
      bodyType: 'suv',
      exteriorColor: 'Pearl White Multi-Coat',
      interiorColor: 'All Black Premium',
      engine: 'Dual Motor AWD Electric (514km WLTP)',
      horsepower: 456,
      doors: 5,
      seats: 5,
      condition: 'certified_pre_owned',
      status: 'available',
      isFeatured: true,
      location: 'Burwood Flagship Showroom',
      shortDescription:
        'Ultra-low kilometre 2024 Model Y Performance with 21" Uberturbine wheels, Autopilot, and battery health 99%.',
      description:
        'Finished in Pearl White Multi-Coat, this 2024 Tesla Model Y Performance delivers blistering 3.7s 0-100 km/h acceleration with zero tailpipe emissions. Includes matrix LED headlights, heat pump, carbon fibre spoiler, and complete HV battery health report.',
      features: [
        '21" Uberturbine Alloy Wheels',
        'Performance Brakes & Lowered Suspension',
        'Autopilot & Traffic-Aware Cruise',
        'Panoramic All-Glass Roof',
        'Heated Front & Rear Seats',
        '15" Central Touchscreen & Premium Audio',
      ],
      inspectionSummary: {
        overallScore: '99 / 100',
        certifiedDate: '2026-11-28',
        highlights: [
          'HV Battery State-of-Health: 99%',
          'Balance of 8-Year Battery & Drive Unit Warranty',
          'Paint thickness factory-original on all panels',
        ],
      },
      primaryImageUrl:
        'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1400&q=85',
      galleryUrls: [
        'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1400&q=85',
        'https://images.unsplash.com/photo-1536700503339-1e4b06520771?auto=format&fit=crop&w=1400&q=85',
      ],
      acquisitionCost: 65000,
      acquisitionDate: '2026-11-22',
      acquisitionSource: 'Corporate Fleet Lease Return',
      reconditioningBudget: 1200,
      reservationDepositAmount: 500,
    },
    {
      title: '2023 BMW M340i xDrive Sedan',
      slug: '2023-bmw-m340i-xdrive-apx-003',
      stockNumber: 'APX-2026-003',
      vin: 'WBA5U92000FN11333',
      make: 'BMW',
      model: 'M340i',
      trim: 'xDrive LCI',
      year: 2023,
      price: 92500,
      originalPrice: 97900,
      mileage: 19400,
      fuelType: 'petrol',
      transmission: 'automatic',
      drivetrain: 'awd',
      bodyType: 'sedan',
      exteriorColor: 'Tanzanite Blue II',
      interiorColor: 'Cognac Vernasca Leather',
      engine: '3.0L TwinPower Turbo Inline-6',
      horsepower: 382,
      doors: 4,
      seats: 5,
      condition: 'certified_pre_owned',
      status: 'available',
      isFeatured: true,
      location: 'Burwood Flagship Showroom',
      shortDescription:
        'LCI curved-display BMW M340i xDrive in rare Tanzanite Blue over Cognac Leather with Harman Kardon audio.',
      description:
        'Powered by BMW’s celebrated B58 3.0L turbo inline-six, this updated LCI M340i xDrive pairs effortless refinement with M Sport differential precision. Equipped with Laserlight headlights, Head-Up Display, and adaptive M suspension.',
      features: [
        'BMW Curved Display (iDrive 8)',
        'M Sport Differential & Adaptive Suspension',
        'Harman Kardon 16-Speaker Audio',
        'Head-Up Display & Driving Assistant Pro',
        'Glass Electric Sunroof',
        '19" M Double-Spoke Wheels',
      ],
      inspectionSummary: {
        overallScore: '97 / 100',
        certifiedDate: '2026-11-18',
        highlights: [
          'New Michelin Pilot Sport 4S tyres fitted',
          'Full BMW Service Inclusive package active',
        ],
      },
      primaryImageUrl:
        'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1400&q=85',
      galleryUrls: [
        'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1400&q=85',
        'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1400&q=85',
      ],
      acquisitionCost: 81000,
      acquisitionDate: '2026-11-05',
      acquisitionSource: 'Dealer Trade-In Acquisition',
      reconditioningBudget: 2400,
      reservationDepositAmount: 500,
    },
    {
      title: '2024 Lexus NX 350h F Sport Hybrid',
      slug: '2024-lexus-nx-350h-f-sport-apx-004',
      stockNumber: 'APX-2026-004',
      vin: 'JTJCKBFZ702004444',
      make: 'Lexus',
      model: 'NX 350h',
      trim: 'F Sport AWD Hybrid',
      year: 2024,
      price: 78900,
      originalPrice: 82500,
      mileage: 11200,
      fuelType: 'hybrid',
      transmission: 'cvt',
      drivetrain: 'awd',
      bodyType: 'suv',
      exteriorColor: 'Sonic Chrome',
      interiorColor: 'Flare Red F Sport Leather',
      engine: '2.5L Self-Charging Hybrid',
      horsepower: 240,
      doors: 5,
      seats: 5,
      condition: 'certified_pre_owned',
      status: 'available',
      isFeatured: true,
      location: 'Burwood Flagship Showroom',
      shortDescription:
        '5.0L/100km hybrid efficiency meets F Sport styling with Mark Levinson audio and panoramic view monitor.',
      description:
        'Immaculately presented 2024 Lexus NX 350h F Sport finished in Sonic Chrome with Flare Red sports seats. Combines whisper-quiet hybrid city driving with Lexus Encore ownership perks.',
      features: [
        '14-inch Lexus Interface Touchscreen',
        'Mark Levinson 17-Speaker Reference Audio',
        'Adaptive Variable Suspension',
        'Panoramic View Monitor & Kick Sensor Tailgate',
        'Wireless Apple CarPlay & Android Auto',
      ],
      primaryImageUrl:
        'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=1400&q=85',
      galleryUrls: [
        'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=1400&q=85',
      ],
      acquisitionCost: 68500,
      acquisitionDate: '2026-11-25',
      acquisitionSource: 'Private Direct Purchase',
      reconditioningBudget: 1500,
      reservationDepositAmount: 500,
    },
    {
      title: '2023 Mercedes-Benz GLC 300 4MATIC',
      slug: '2023-mercedes-benz-glc-300-apx-005',
      stockNumber: 'APX-2026-005',
      vin: 'W1N2546472F005555',
      make: 'Mercedes-Benz',
      model: 'GLC 300',
      trim: 'AMG Line 4MATIC',
      year: 2023,
      price: 89900,
      mileage: 21500,
      fuelType: 'hybrid',
      transmission: 'automatic',
      drivetrain: 'awd',
      bodyType: 'suv',
      exteriorColor: 'Obsidian Black',
      interiorColor: 'Sienna Brown Artico',
      engine: '2.0L Turbo Mild-Hybrid',
      horsepower: 255,
      doors: 5,
      seats: 5,
      condition: 'used',
      status: 'reserved',
      isFeatured: false,
      location: 'Burwood Flagship Showroom',
      shortDescription:
        'New-generation W254 GLC 300 AMG Line with Burmester 3D sound, Digital Light LEDs, and panoramic roof.',
      description:
        'Stunning new-shape Mercedes-Benz GLC 300 4MATIC featuring MBUX portrait display, Burmester 3D surround sound, and AMG exterior styling package.',
      features: [
        'AMG Line Exterior & Interior Package',
        'Burmester 3D Surround Sound',
        'Panoramic Sliding Sunroof',
        'MBUX Augmented Reality Navigation',
      ],
      primaryImageUrl:
        'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1400&q=85',
      galleryUrls: [
        'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1400&q=85',
      ],
      acquisitionCost: 78500,
      acquisitionDate: '2026-11-12',
      acquisitionSource: 'Prestige Wholesale Auction',
      reconditioningBudget: 1800,
      reservationDepositAmount: 500,
    },
    {
      title: '2022 Audi RS Q3 Sportback Quattro',
      slug: '2022-audi-rs-q3-sportback-apx-006',
      stockNumber: 'APX-2026-006',
      vin: 'WAUZZZF36N1006666',
      make: 'Audi',
      model: 'RS Q3',
      trim: 'Sportback 2.5 TFSI',
      year: 2022,
      price: 86500,
      mileage: 28400,
      fuelType: 'petrol',
      transmission: 'dct',
      drivetrain: 'awd',
      bodyType: 'suv',
      exteriorColor: 'Nardo Grey',
      interiorColor: 'Fine Nappa Honeycomb Black',
      engine: '2.5L 5-Cylinder Turbo',
      horsepower: 394,
      doors: 5,
      seats: 5,
      condition: 'used',
      status: 'available',
      isFeatured: false,
      location: 'Burwood Flagship Showroom',
      shortDescription:
        'Iconic 5-cylinder Nardo Grey RS Q3 Sportback with RS Sports Exhaust, Matrix LEDs, and Sonos 3D audio.',
      description:
        'One of the last iconic 2.5L inline-5 turbocharged performance crossovers, finished in Audi exclusive Nardo Grey with RS honeycomb sports seats and red brake calipers.',
      features: [
        'RS Sports Exhaust System',
        '21" Audi Sport Alloy Wheels',
        'SONOS 3D Premium Sound',
        'Virtual Cockpit Plus with RS Mode',
      ],
      primaryImageUrl:
        'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=85',
      galleryUrls: [
        'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=85',
      ],
      acquisitionCost: 75000,
      acquisitionDate: '2026-11-15',
      acquisitionSource: 'Private Direct Purchase',
      reconditioningBudget: 2100,
      reservationDepositAmount: 500,
    },
    {
      title: '2024 Toyota LandCruiser Prado Kakadu',
      slug: '2024-toyota-landcruiser-prado-kakadu-apx-007',
      stockNumber: 'APX-2026-007',
      vin: 'JTEBR3FJ50K007777',
      make: 'Toyota',
      model: 'LandCruiser Prado',
      trim: 'Kakadu 7-Seat 4WD',
      year: 2024,
      price: 94900,
      mileage: 15800,
      fuelType: 'diesel',
      transmission: 'automatic',
      drivetrain: 'four_wd',
      bodyType: 'suv',
      exteriorColor: 'Glacier White',
      interiorColor: 'Black Semi-Aniline Leather',
      engine: '2.8L Turbo-Diesel 48V',
      horsepower: 201,
      doors: 5,
      seats: 7,
      condition: 'certified_pre_owned',
      status: 'sold',
      isFeatured: false,
      location: 'Burwood Flagship Showroom',
      shortDescription:
        'Top-spec 7-seat Prado Kakadu with Crawl Control, JBL 14-speaker audio, and factory tow bar.',
      description:
        'Flagship Toyota LandCruiser Prado Kakadu ready for touring or city family duties with complete Toyota service logbooks.',
      features: ['7 Seats', 'Multi-Terrain Monitor', 'JBL Audio', 'Adaptive Variable Suspension'],
      primaryImageUrl:
        'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=85',
      galleryUrls: [
        'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=85',
      ],
      acquisitionCost: 82000,
      acquisitionDate: '2026-10-12',
      acquisitionSource: 'Wholesale Fleet Partner',
      reconditioningBudget: 1500,
      reservationDepositAmount: 500,
    },
    {
      title: '2023 Hyundai IONIQ 5 Epiq AWD',
      slug: '2023-hyundai-ioniq-5-epiq-awd-apx-008',
      stockNumber: 'APX-2026-008',
      vin: 'KMHKR81EFPU008888',
      make: 'Hyundai',
      model: 'IONIQ 5',
      trim: 'Epiq Dual Motor 77.4kWh',
      year: 2023,
      price: 66900,
      mileage: 16200,
      fuelType: 'electric',
      transmission: 'automatic',
      drivetrain: 'awd',
      bodyType: 'hatchback',
      exteriorColor: 'Cyber Grey Matte',
      interiorColor: 'Dark Pebble Eco Leather',
      engine: '77.4kWh 800V Dual Motor EV',
      horsepower: 320,
      doors: 5,
      seats: 5,
      condition: 'certified_pre_owned',
      status: 'in_prep',
      isFeatured: false,
      location: 'Reconditioning Workshop',
      shortDescription:
        '800V ultra-fast charging IONIQ 5 Epiq AWD currently completing final detailing and roadworthy prep.',
      description:
        'Futuristic 800V architecture capable of 10-80% DC fast charging in 18 minutes, featuring relaxation front seats, Bose audio, and V2L capability.',
      features: ['800V Fast Charging', 'Vehicle-to-Load (V2L)', 'Vision Roof', 'Bose Audio'],
      primaryImageUrl:
        'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1400&q=85',
      galleryUrls: [
        'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1400&q=85',
      ],
      acquisitionCost: 57500,
      acquisitionDate: '2026-12-01',
      acquisitionSource: 'Private Direct Purchase',
      reconditioningBudget: 1200,
      reservationDepositAmount: 500,
    },
  ];

  const createdVehicles: Record<string, any> = {};
  for (const v of seedVehicles) {
    const ext = Array.from(new Set([v.primaryImageUrl, ...(v.galleryUrls || [])].filter(Boolean)));
    createdVehicles[v.stockNumber] = await strapi.documents('api::vehicle.vehicle').create({
      data: {
        ...v,
        exteriorImages: ext,
        interiorImages: sampleInteriorImages.slice(1),
        videos: defaultVideosForVehicle(v.primaryImageUrl),
        ownershipType: 'company_owned',
        partnerDealer: primaryPartner.documentId,
      } as any,
    });
  }

  // 5. Seed Vehicle Expenses
  const expensesSeed = [
    {
      title: '150-Point Mechanical & Porsche PIWIS Diagnostic',
      category: 'inspection',
      amount: 450,
      expenseDate: '2026-11-12',
      vendorName: 'EuroSpec Diagnostics',
      invoiceNumber: 'INV-8821',
      status: 'paid',
      vehicle: createdVehicles['APX-2026-001'].documentId,
    },
    {
      title: '2-Stage Paint Correction & Ceramic Sealant',
      category: 'detailing',
      amount: 1250,
      expenseDate: '2026-11-15',
      vendorName: 'Prestige Auto Spa',
      invoiceNumber: 'PAS-4410',
      status: 'paid',
      vehicle: createdVehicles['APX-2026-001'].documentId,
    },
    {
      title: '4x Michelin Pilot Sport 4S Tyres + Alignment',
      category: 'mechanical',
      amount: 2150,
      expenseDate: '2026-11-08',
      vendorName: 'Sydney Performance Tyres',
      invoiceNumber: 'SPT-9912',
      status: 'paid',
      vehicle: createdVehicles['APX-2026-003'].documentId,
    },
    {
      title: 'HV Battery Diagnostic & Full Interior Detail',
      category: 'detailing',
      amount: 680,
      expenseDate: '2026-11-24',
      vendorName: 'Prestige Auto Spa',
      invoiceNumber: 'PAS-4455',
      status: 'paid',
      vehicle: createdVehicles['APX-2026-002'].documentId,
    },
    {
      title: 'Enclosed Transporter Delivery from Melbourne',
      category: 'transport',
      amount: 1100,
      expenseDate: '2026-10-14',
      vendorName: 'National Car Carriers',
      invoiceNumber: 'NCC-3019',
      status: 'paid',
      vehicle: createdVehicles['APX-2026-007'].documentId,
    },
    {
      title: 'Roadworthy Inspection & 12-Month Rego Renewal',
      category: 'registration',
      amount: 950,
      expenseDate: '2026-10-16',
      vendorName: 'Service NSW',
      invoiceNumber: 'NSW-7721',
      status: 'paid',
      vehicle: createdVehicles['APX-2026-007'].documentId,
    },
  ];

  for (const exp of expensesSeed) {
    await strapi.documents('api::vehicle-expense.vehicle-expense').create({
      data: {
        ...exp,
        recordedBy: ownerUser?.id,
      } as any,
    });
  }

  // 6. Seed Active Reservation & Payment for APX-2026-005 (Mercedes GLC 300)
  const glcReservation = await strapi.documents('api::reservation.reservation').create({
    data: {
      reservationCode: 'RES-20261212-GLC5',
      customerName: 'Olivia Henderson',
      customerEmail: 'olivia.henderson@example.com',
      customerPhone: '+61 423 555 889',
      depositAmount: 500,
      currency: 'AUD',
      status: 'active',
      expiresAt: new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString(),
      notes: 'Customer flying in Saturday morning for handover inspection.',
      stripeSessionId: 'demo_sess_RES-20261212-GLC5',
      stripePaymentIntentId: 'demo_pi_RES-20261212-GLC5',
      vehicle: createdVehicles['APX-2026-005'].documentId,
    },
  });

  await strapi.documents('api::payment.payment').create({
    data: {
      paymentReference: 'PAY-20261212-GLC5',
      paymentType: 'reservation_deposit',
      paymentMethod: 'stripe',
      amount: 500,
      currency: 'AUD',
      status: 'succeeded',
      paidAt: '2026-12-12T10:15:00.000Z',
      customerName: 'Olivia Henderson',
      customerEmail: 'olivia.henderson@example.com',
      stripeSessionId: 'demo_sess_RES-20261212-GLC5',
      stripePaymentIntentId: 'demo_pi_RES-20261212-GLC5',
      vehicle: createdVehicles['APX-2026-005'].documentId,
      reservation: glcReservation.documentId,
    },
  });

  // 7. Seed Completed Sale & Payment for APX-2026-007 (Prado Kakadu)
  const pradoSale = await strapi.documents('api::sale.sale').create({
    data: {
      saleNumber: 'SALE-20261118-0001',
      customerName: 'Gregory & Sarah Walsh',
      customerEmail: 'walsh.family@example.com',
      customerPhone: '+61 411 789 321',
      customerAddress: '18 Harbour View Crescent, Balmain NSW 2041',
      salePrice: 94900,
      discountAmount: 1400,
      tradeInAllowance: 0,
      feesAndTaxes: 3850,
      depositApplied: 500,
      netAmountDue: 96850,
      saleDate: '2026-11-18',
      paymentStatus: 'paid',
      status: 'completed',
      paymentMethod: 'bank_transfer',
      notes: 'Full EFT settlement cleared; handed over with 2 keys and logbooks.',
      acquisitionCostSnapshot: 82000,
      totalExpensesSnapshot: 2050,
      grossProfit: 9450, // (94900 - 1400) - (82000 + 2050)
      profitMarginPercent: 10.11,
      vehicle: createdVehicles['APX-2026-007'].documentId,
      salesperson: salesUser?.id ?? ownerUser?.id,
    },
  });

  await strapi.documents('api::payment.payment').create({
    data: {
      paymentReference: 'PAY-20261118-0001',
      paymentType: 'full_payment',
      paymentMethod: 'bank_transfer',
      amount: 96850,
      currency: 'AUD',
      status: 'succeeded',
      paidAt: '2026-11-18T14:30:00.000Z',
      customerName: 'Gregory & Sarah Walsh',
      customerEmail: 'walsh.family@example.com',
      vehicle: createdVehicles['APX-2026-007'].documentId,
      sale: pradoSale.documentId,
      recordedBy: salesUser?.id ?? ownerUser?.id,
    },
  });

  // 8. Seed Sample Enquiries & Test Drives
  await strapi.documents('api::enquiry.enquiry').create({
    data: {
      referenceCode: 'ENQ-20261213-A1B2',
      customerName: 'Nathaniel Brooks',
      customerEmail: 'nathaniel.brooks@example.com',
      customerPhone: '+61 431 222 990',
      preferredContact: 'phone',
      enquiryType: 'vehicle_enquiry',
      message: 'Interested in the 2023 Porsche Macan S. Does it include the remainder of the Porsche Approved warranty?',
      status: 'new',
      source: 'website',
      vehicle: createdVehicles['APX-2026-001'].documentId,
      assignedTo: salesUser?.id,
    },
  });

  await strapi.documents('api::enquiry.enquiry').create({
    data: {
      referenceCode: 'ENQ-20261212-C3D4',
      customerName: 'Priya Nair',
      customerEmail: 'priya.nair@example.com',
      customerPhone: '+61 455 812 004',
      preferredContact: 'email',
      enquiryType: 'finance',
      message: 'Looking for a 60-month chattel mortgage quote on the 2024 Tesla Model Y Performance with 20% deposit.',
      status: 'contacted',
      source: 'website',
      vehicle: createdVehicles['APX-2026-002'].documentId,
      assignedTo: salesUser?.id,
    },
  });

  await strapi.documents('api::test-drive.test-drive').create({
    data: {
      bookingCode: 'TD-20261215-M340',
      customerName: 'James Thornton',
      customerEmail: 'james.thornton@example.com',
      customerPhone: '+61 408 331 742',
      preferredDate: '2026-12-16',
      preferredTimeSlot: '10:30 AM',
      driverLicenseVerified: false,
      status: 'confirmed',
      notes: 'Comparing the M340i against an Audi S4.',
      vehicle: createdVehicles['APX-2026-003'].documentId,
      assignedTo: salesUser?.id,
    },
  });

  // 9. Seed CMS Articles
  const articlesSeed = [
    {
      title: 'What Our 150-Point Pre-Sale Inspection Actually Checks',
      slug: '150-point-pre-sale-inspection-guide',
      category: 'buying_guide',
      excerpt:
        'From paint depth readings and PPSR provenance to EV battery state-of-health, see how we certify every showroom vehicle.',
      content:
        'Before any vehicle enters the Apex Motors showroom, our technicians execute a structured 150-point audit covering mechanical health, ECU fault logs, suspension wear, tyre tread depth, and verified logbook provenance.',
      coverImageUrl:
        'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1200&q=80',
      isPublished: true,
      publishedDate: '2026-11-20',
    },
    {
      title: 'Buying a Used EV in 2026: Understanding Battery State of Health',
      slug: 'buying-used-ev-battery-state-of-health',
      category: 'buying_guide',
      excerpt:
        'Learn why battery thermal management and DC fast-charge history matter more than odometer reading alone.',
      content:
        'Modern electric vehicles like the Tesla Model Y and Hyundai IONIQ 5 retain well over 90% usable capacity past 100,000 km when properly cared for. Every EV at Apex Motors includes a verified battery diagnostic printout.',
      coverImageUrl:
        'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80',
      isPublished: true,
      publishedDate: '2026-12-01',
    },
    {
      title: 'How Refundable Online Vehicle Holds Protect Your Purchase',
      slug: 'how-refundable-vehicle-holds-work',
      category: 'financing',
      excerpt:
        'Reserve your chosen car from home for 48 hours while arranging an inspection, test drive, or finance approval.',
      content:
        'Great prestige stock moves quickly. Our \$500 Stripe reservation deposit temporarily takes the car off the market for 48 hours with zero risk—100% refundable if the car is not right for you.',
      coverImageUrl:
        'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1200&q=80',
      isPublished: true,
      publishedDate: '2026-12-05',
    },
  ];

  for (const art of articlesSeed) {
    await strapi.documents('api::cms-article.cms-article').create({
      data: art as any,
    });
  }

  // 10. Seed sample CMS dynamic page
  const existingPagesCount = await strapi.documents('api::cms-page.cms-page').count({});
  if (existingPagesCount === 0) {
    await strapi.documents('api::cms-page.cms-page').create({
      data: {
        title: 'Seasonal Warranty & Detailing Offer',
        slug: 'seasonal-warranty-offer',
        heroBadge: 'Limited Showroom Promotion',
        heroTitle: 'Complimentary Ceramic Sealant & 12-Month Roadside Cover',
        heroSubtitle:
          'Every certified vehicle reserved this month includes complimentary interior sanitisation, exterior ceramic sealant, and 12 months of national roadside assistance.',
        body: 'Reserve any available vehicle in our Burwood showroom with a $500 refundable Stripe deposit to lock in this seasonal delivery package.',
        isPublished: true,
      },
    });
  }
}
