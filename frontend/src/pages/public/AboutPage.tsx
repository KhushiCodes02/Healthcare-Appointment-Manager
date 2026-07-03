import { motion } from 'framer-motion';
import { Heart, Shield, Users, Zap } from 'lucide-react';

const values = [
  { icon: Heart, title: 'Compassion', desc: 'We put patients first in everything we do.' },
  { icon: Shield, title: 'Trust', desc: 'Your health data is safe and secure with us.' },
  { icon: Users, title: 'Community', desc: 'Building a healthier community together.' },
  { icon: Zap, title: 'Innovation', desc: 'Using technology to improve healthcare access.' },
];

const team = [
  { name: 'Dr. Sarah Johnson', role: 'Chief Medical Officer', initials: 'SJ' },
  { name: 'Alex Chen', role: 'Lead Developer', initials: 'AC' },
  { name: 'Maria Garcia', role: 'Product Designer', initials: 'MG' },
  { name: 'James Wilson', role: 'Operations Head', initials: 'JW' },
];

export default function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      {/* Mission */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-16">
        <h1 className="text-4xl font-bold text-text-primary mb-4">About HealthCare</h1>
        <p className="text-lg text-text-secondary max-w-3xl mx-auto">
          We believe quality healthcare should be accessible to everyone. Our platform connects patients
          with trusted doctors, streamlines appointments, and uses AI to provide better health insights.
        </p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
        {[
          { num: '500+', label: 'Doctors' },
          { num: '50K+', label: 'Patients' },
          { num: '10+', label: 'Cities' },
          { num: '99%', label: 'Satisfaction' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
            className="text-center p-6 bg-white dark:bg-gray-800 rounded-xl border border-border"
          >
            <div className="text-3xl font-bold text-primary">{stat.num}</div>
            <div className="text-sm text-text-muted mt-1">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Values */}
      <h2 className="text-2xl font-bold text-text-primary text-center mb-8">Our Values</h2>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-16">
        {values.map((v, i) => (
          <motion.div
            key={v.title}
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
            className="p-6 bg-white dark:bg-gray-800 rounded-xl border border-border text-center"
          >
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
              <v.icon className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">{v.title}</h3>
            <p className="text-sm text-text-secondary">{v.desc}</p>
          </motion.div>
        ))}
      </div>

      {/* Team */}
      <h2 className="text-2xl font-bold text-text-primary text-center mb-8">Our Team</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {team.map((member, i) => (
          <motion.div
            key={member.name}
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
            className="text-center p-6 bg-white dark:bg-gray-800 rounded-xl border border-border"
          >
            <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white text-xl font-bold mx-auto mb-3">
              {member.initials}
            </div>
            <h3 className="font-semibold text-text-primary">{member.name}</h3>
            <p className="text-sm text-text-muted">{member.role}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
