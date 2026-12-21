/** Business wording from the original Rajani Jewels site: questions, policies and what the house stands for. */
export interface Section { h: string; p?: string; list?: string[] }
export interface Policy { slug: string; title: string; intro: string; sections: Section[] }

export const FAQS: { q: string; a: string }[] = [
  {
    "q": "What products do you offer?",
    "a": "We offer a wide range of jewelry including designer gold rings, diamond pendants, earrings, necklace sets, and more. All products are crafted with high-quality materials and latest designs."
  },
  {
    "q": "Do you provide free delivery?",
    "a": "Yes, we offer free delivery on all products across India."
  },
  {
    "q": "How can I place an order?",
    "a": "You can place an order by clicking on the “Enquiry Now” button on any product. Our team will contact you to confirm details and assist with the purchase."
  },
  {
    "q": "Do you offer customization?",
    "a": "Yes, we provide customization options for selected jewelry items. You can contact us with your requirements, and we'll help create your desired design."
  },
  {
    "q": "What payment methods do you accept?",
    "a": "We accept online bank transfer, UPI, and other secure payment methods. Details will be shared during order confirmation."
  },
  {
    "q": "How long does delivery take?",
    "a": "Delivery usually takes 5–10 working days, depending on product availability and your location."
  },
  {
    "q": "Can I return or exchange a product?",
    "a": "Yes, we offer return/exchange on selected items within a limited time period. Please check our return policy or contact support for details."
  },
  {
    "q": "Are your products certified?",
    "a": "Yes, our jewelry is made with certified materials and follows quality standards to ensure authenticity and durability."
  }
];

export const POLICIES: Policy[] = [
 {
  "slug": "refund-returns",
  "title": "Refund & Return Policy",
  "intro": "We want you to be satisfied with your purchase. Please read our return and refund policy carefully.",
  "sections": [
   { "h": "Return Eligibility", "list": [ "Returns are accepted only on selected products", "Request must be made within 3–7 days of delivery", "Product must be unused, unworn, and in original packaging", "Original invoice/receipt is required" ]
   },
   { "h": "Non-Returnable Items", "p": "The following items are not eligible for return:", "list": [ "Customized or made-to-order jewelry", "Products damaged due to misuse", "Items purchased during special offers or clearance sales (if mentioned)" ]
   },
   { "h": "Return Process", "list": [ "Contact us via email or phone to request a return", "Share order details and reason for return", "Our team will guide you with the return steps" ]
   },
   { "h": "Refund Policy", "list": [ "Refund will be processed after product inspection", "Amount will be refunded via original payment method or agreed option", "Refund processing time: 5–10 working days" ]
   },
   { "h": "Exchange Policy", "list": [ "Exchange is available for eligible products", "You can request exchange for size/design (subject to availability)" ]
   },
   { "h": "Damaged or Wrong Product", "p": "If you receive a damaged or incorrect item:", "list": [ "Inform us within 24–48 hours of delivery", "Share photos/videos for verification", "We will arrange replacement or refund" ]
   },
   { "h": "Shipping Charges", "list": [ "Return shipping charges may be applicable", "In case of damaged/wrong product, we will bear the shipping cost" ]
   },
   { "h": "Contact Us", "p": "For return or refund requests, contact us:", "list": [ "Email: sales@rajanijewels.com", "Phone: +91 85294 12560", "Address: 518, 5th Floor, Shashwat, Pipla Sheri, Mahidharpura, Surat – 395003" ]
   }
  ]
 },
 {
  "slug": "terms",
  "title": "Terms & Conditions",
  "intro": "Welcome to our website. By accessing or using our website, you agree to follow the terms and conditions mentioned below. Please read them carefully.",
  "sections": [
   { "h": "General", "p": "By using this website, you confirm that you are at least 18 years old or using it under the supervision of a parent or guardian."
   },
   { "h": "Products & Information", "p": "We try to ensure all product details, images, and prices are accurate. However, errors may occur, and we reserve the right to correct them without prior notice."
   },
   { "h": "Pricing & Payment", "list": [ "All prices are listed in INR (₹)", "Prices may change at any time without notice", "Orders will be confirmed only after successful payment or enquiry confirmation" ]
   },
   { "h": "Order Process", "list": [ "Orders can be placed through the “Enquiry Now” option", "Our team will contact you to confirm product details, pricing, and delivery", "We reserve the right to cancel any order due to unavailability or incorrect information" ]
   },
   { "h": "Shipping & Delivery", "list": [ "We offer delivery across India", "Delivery timelines may vary depending on location and product availability", "Delays due to unforeseen circumstances are not under our control" ]
   },
   { "h": "Return & Exchange", "list": [ "Returns/exchanges are accepted only on selected products", "Requests must be made within a limited time after delivery", "The product must be unused and in original condition" ]
   },
   { "h": "Intellectual Property", "p": "All content on this website (images, text, logo, design) is our property and cannot be copied or used without permission."
   },
   { "h": "User Conduct", "p": "You agree not to:", "list": [ "Use the website for any illegal activity", "Provide false or misleading information", "Attempt to harm or disrupt the website" ]
   },
   { "h": "Limitation of Liability", "p": "We are not responsible for any indirect or incidental damages arising from the use of our website or products."
   },
   { "h": "Privacy", "p": "Your use of the website is also governed by our Privacy Policy."
   },
   { "h": "Changes to Terms", "p": "We reserve the right to update these Terms & Conditions at any time. Changes will be posted on this page."
   },
   { "h": "Contact Us", "p": "If you have any questions, you can contact us:", "list": [ "Email: sales@rajanijewels.com", "Phone: +91 85294 12560", "Address: 518, 5th Floor, Shashwat, Pipla Sheri, Mahidharpura, Surat – 395003" ]
   }
  ]
 },
 {
  "slug": "privacy",
  "title": "Privacy Policy",
  "intro": "We value your privacy and are committed to protecting your personal information. This Privacy Policy explains how we collect, use, and safeguard your data when you visit our website.",
  "sections": [
   { "h": "Information We Collect", "p": "We may collect the following information:", "list": [ "Name, phone number, and email address", "Shipping and billing address", "Any details you submit through enquiry forms", "Basic browsing data (like pages visited, device info)" ]
   },
   { "h": "How We Use Your Information", "p": "We use your information to:", "list": [ "Respond to your enquiries and provide customer support", "Process orders and communicate order updates", "Improve our website and services", "Send important updates or promotional offers (only if you agree)" ]
   },
   { "h": "Data Protection", "p": "We take appropriate security measures to protect your personal data from unauthorized access, misuse, or disclosure."
   },
   { "h": "Sharing of Information", "p": "We do not sell, trade, or rent your personal information to others. Your data may only be shared with trusted service providers (like delivery partners) to complete your order."
   },
   { "h": "Cookies", "p": "Our website may use cookies to enhance your browsing experience and analyze website traffic. You can choose to disable cookies in your browser settings."
   },
   { "h": "Third-Party Links", "p": "Our website may contain links to other websites. We are not responsible for the privacy practices of those external sites."
   },
   { "h": "Your Rights", "p": "You have the right to:", "list": [ "Access your personal data", "Request correction or deletion", "Opt-out of marketing communications" ]
   },
   { "h": "Updates to This Policy", "p": "We may update this Privacy Policy from time to time. Changes will be posted on this page."
   },
   { "h": "Contact Us", "p": "If you have any questions about this Privacy Policy, you can contact us:", "list": [ "Email: sales@rajanijewels.com", "Phone: +91 85294 12560", "Address: 518, 5th Floor, Shashwat, Pipla Sheri, Mahidharpura, Surat – 395003" ]
   }
  ]
 }
];
export const policy = (slug: string) => POLICIES.find((p) => p.slug === slug)!;

export const CRAFTS: { title: string; text: string; to: string }[] = [
  { title: "Polki jewellery", text: "Uncut diamond jewellery set in 22K & 18K gold with timeless royal elegance.", to: "/collections/polki-jewellery" },
  { title: "Diamond jewellery", text: "Certified brilliant-cut diamonds in classic, bridal, and contemporary designs.", to: "/collections/diamond-jewellery" },
  { title: "Gemstone jewellery", text: "Natural rubies, emeralds, sapphires, pearls, and more, selected for beauty and character.", to: "/collections/gemstone-jewellery" },
  { title: "Gold jewellery", text: "BIS hallmarked gold jewellery designed for weddings, gifting, and daily elegance.", to: "/collections/gold-jewellery" },
  { title: "Bespoke customization", text: "Have a design in mind? We transform your vision into wearable art.", to: "/contact?subject=Custom%20design" },
];

export const WHY: { title: string; text: string }[] = [
  { title: "Authentic Materials", text: "BIS hallmarked gold, certified diamonds, and natural gemstones with complete transparency." },
  { title: "Handmade Craftsmanship", text: "Every jewellery piece is handcrafted with strict quality checks at every stage." },
  { title: "Personalized Designs", text: "Custom-made jewellery crafted around your story, style, and occasion." },
  { title: "Trusted Relationships", text: "Serving clients across India and beyond with quality, trust, and timeless designs." },
];

/** Indian ring size, inside diameter in mm, US size */
export const RING_SIZES = [["8", "15.6", "4.5"], ["10", "16.2", "5"], ["12", "16.8", "6"], ["14", "17.3", "6.5"], ["16", "17.8", "7.5"], ["18", "18.5", "8"], ["20", "19.1", "9"], ["22", "19.8", "10"], ["24", "20.4", "10.5"]];
