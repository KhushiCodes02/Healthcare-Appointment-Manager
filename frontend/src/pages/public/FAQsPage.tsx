import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Search } from 'lucide-react';

const faqs = [
  {
    category: 'Appointments',
    items: [
      { q: 'How do I book an appointment?', a: 'Simply create an account, search for a doctor by specialization or name, select an available time slot, and confirm your booking.' },
      { q: 'Can I cancel or reschedule?', a: 'Yes, you can cancel or reschedule appointments from your dashboard up to 24 hours before the scheduled time.' },
      { q: 'Is there a cancellation fee?', a: 'No, cancellations are free. However, we encourage you to cancel early so other patients can book the slot.' },
    ],
  },
  {
    category: 'Payments',
    items: [
      { q: 'How do I pay for appointments?', a: 'Payment can be made online through our secure payment gateway or in-person at the clinic.' },
      { q: 'Are there any hidden charges?', a: 'No, the consultation fee displayed on the doctor\'s profile is the final amount you pay.' },
    ],
  },
  {
    category: 'Medical Records',
    items: [
      { q: 'Are my medical records secure?', a: 'Yes, all your medical data is encrypted and stored securely. Only you and your doctor can access it.' },
      { q: 'Can I download my prescriptions?', a: 'Yes, you can view and download your prescriptions from your patient dashboard anytime.' },
    ],
  },
  {
    category: 'Account',
    items: [
      { q: 'How do I reset my password?', a: 'Click on "Forgot Password" on the login page and follow the instructions sent to your email.' },
      { q: 'Can I have multiple profiles?', a: 'Each user can have only one profile. If you need to add a family member, they can create their own account.' },
    ],
  },
];

export default function FAQsPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [activeCategory, setActiveCategory] = useState('Appointments');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = [...new Set(faqs.map((f) => f.category))];

  const currentFaqs = faqs.find((f) => f.category === activeCategory);
  const filteredItems = currentFaqs?.items.filter(
    (item) => item.q.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-4xl font-bold text-text-primary text-center mb-4">Frequently Asked Questions</h1>
        <p className="text-text-secondary text-center mb-8">Find answers to common questions about our service.</p>

        {/* Search */}
        <div className="relative max-w-md mx-auto mb-8">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-text-muted" />
          <input
            type="text"
            placeholder="Search questions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Category tabs */}
        <div className="flex flex-wrap gap-2 justify-center mb-8">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => { setActiveCategory(cat); setOpenIndex(null); }}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                activeCategory === cat
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-text-secondary hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* FAQ accordion */}
        <div className="space-y-3">
          {filteredItems.map((item, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-border overflow-hidden">
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
              >
                <span className="font-medium text-text-primary pr-4">{item.q}</span>
                <ChevronDown className={`h-5 w-5 text-text-muted shrink-0 transition-transform ${openIndex === i ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {openIndex === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <p className="px-4 pb-4 text-text-secondary text-sm">{item.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        {filteredItems.length === 0 && (
          <p className="text-center text-text-muted py-8">No matching questions found.</p>
        )}
      </motion.div>
    </div>
  );
}
