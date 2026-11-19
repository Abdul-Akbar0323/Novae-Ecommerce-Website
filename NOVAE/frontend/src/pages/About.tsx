import { Link } from 'react-router-dom';
import { Leaf, Users, Globe, Award } from 'lucide-react';
import { useSiteContent } from '@/context/SiteContentContext';

export default function About() {
  const { content } = useSiteContent();
  const about = content.about;
  const icons = [Award, Leaf, Users, Globe];
  return (
    <div className="min-h-screen pt-20 lg:pt-24">
      {/* Hero */}
      <section className="relative h-[60vh] min-h-[400px] flex items-center overflow-hidden">
        <div className="absolute inset-0">
          {about.heroImage && <img src={about.heroImage} alt={about.heroTitle} className="w-full h-full object-cover" />}
          <div className="absolute inset-0 bg-black/50" />
        </div>
        <div className="relative section-padding w-full">
          <div className="max-w-2xl text-white">
            <p className="text-sm uppercase tracking-widest mb-4">{about.heroEyebrow}</p>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight">{about.heroTitle}</h1>
          </div>
        </div>
      </section>

      {/* Philosophy */}
      <section className="section-padding py-16 lg:py-24">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-nova-900 mb-6">{about.philosophyTitle}</h2>
          <p className="text-lg text-nova-600 leading-relaxed">
            {about.philosophyBody}
          </p>
        </div>
      </section>

      {/* Values */}
      <section className="section-padding py-16 lg:py-24 bg-nova-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-nova-900 text-center mb-12">{about.valuesTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {about.values.map((value, index) => {
              const Icon = icons[index % icons.length];
              return (
              <div key={value.title} className="text-center">
                <div className="w-14 h-14 bg-nova-900 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-semibold text-nova-900 mb-2">{value.title}</h3>
                <p className="text-sm text-nova-600 leading-relaxed">{value.description}</p>
              </div>
            );})}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="section-padding py-16 lg:py-24">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
          {about.stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-3xl md:text-4xl font-bold text-nova-900">{stat.value}</p>
              <p className="text-sm text-nova-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Sustainability */}
      <section className="section-padding py-16 lg:py-24 bg-nova-900 text-white">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-6">{about.sustainabilityTitle}</h2>
          <p className="text-white/80 leading-relaxed mb-8">
            {about.sustainabilityBody}
          </p>
          <Link to="/shop" className="btn-primary bg-white text-nova-900 hover:bg-nova-100 inline-flex">
            {about.sustainabilityAction}
          </Link>
        </div>
      </section>
    </div>
  );
}
