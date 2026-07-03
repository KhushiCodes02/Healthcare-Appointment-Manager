import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Stethoscope, Heart, Brain, Bone, Eye, Ear,
  Smile, Baby, Microscope, Syringe, Scan,
  Activity, Pill,
} from 'lucide-react';
import { cn } from '../../lib/utils';

const services = [
  { icon: Stethoscope, title: 'General Medicine', desc: 'Comprehensive primary care for all ages.', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
  { icon: Heart, title: 'Cardiology', desc: 'Heart health检查和 treatment.', color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20' },
  { icon: Brain, title: 'Neurology', desc: 'Brain and nervous system care.', color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20' },
  { icon: Bone, title: 'Orthopedics', desc: 'Bone, joint, and muscle care.', color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20' },
  { icon: Eye, title: 'Ophthalmology', desc: 'Eye exams and vision care.', color: 'text-teal-500', bg: 'bg-teal-50 dark:bg-teal-900/20' },
  { icon: Ear, title: 'ENT', desc: 'Ear, nose, and throat treatment.', color: 'text-indigo-500', bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
  { icon: Smile, title: 'Dentistry', desc: 'Dental checkups and procedures.', color: 'text-cyan-500', bg: 'bg-cyan-50 dark:bg-cyan-900/20' },
  { icon: Baby, title: 'Pediatrics', desc: 'Specialized care for children.', color: 'text-pink-500', bg: 'bg-pink-50 dark:bg-pink-900/20' },
  { icon: Microscope, title: 'Pathology', desc: 'Lab tests and diagnostics.', color: 'text-violet-500', bg: 'bg-violet-50 dark:bg-violet-900/20' },
  { icon: Syringe, title: 'Vaccination', desc: 'Immunizations for all ages.', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20' },
  { icon: Activity, title: 'Preventive Care', desc: 'Health checkups and screenings.', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20' },
  { icon: Pill, title: 'Pharmacy', desc: 'Prescription management.', color: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-900/20' },
];

export default function ServicesPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
        <h1 className="text-4xl font-bold text-text-primary mb-4">Our Services</h1>
        <p className="text-lg text-text-secondary max-w-2xl mx-auto">
          We offer a wide range of healthcare services to meet your needs.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {services.map((service, i) => (
          <motion.div
            key={service.title}
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-border hover:shadow-md transition-all card-hover"
          >
            <div className={cn('w-12 h-12 rounded-lg flex items-center justify-center mb-4', service.bg)}>
              <service.icon className={cn('h-6 w-6', service.color)} />
            </div>
            <h3 className="font-semibold text-text-primary mb-2">{service.title}</h3>
            <p className="text-sm text-text-secondary mb-4">{service.desc}</p>
            <Link to="/doctors" className="text-sm text-primary hover:underline">
              Find a specialist &rarr;
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
