import React from 'react';

export default function HeroSection({ setActiveTab }) {
  return (
    <div className="space-y-16">
      {/* 1. Hero Banner */}
      <section className="bg-blue-600 text-white py-16 px-6 rounded-3xl mx-4 mt-4 shadow-xl text-center relative overflow-hidden">
        <div className="max-w-4xl mx-auto relative z-10">
          <div className="inline-block bg-white/15 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold mb-4 border border-white/20">
            <i className="fas fa-bolt text-amber-400 mr-1.5"></i> Direct Support • Zero Middlemen • Real Impact
          </div>
          <h1 className="text-4xl md:text-6xl font-black mb-4 tracking-tight leading-tight">
            Connecting Genuine Need with Generous Hearts
          </h1>
          <p className="text-base md:text-lg text-blue-100 max-w-2xl mx-auto font-normal leading-relaxed mb-8">
            A peer-to-peer initiative linking students and families facing educational or medical challenges directly with caring supporters.
          </p>

          <button
            onClick={() => setActiveTab('helpboard')}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold px-8 py-3.5 rounded-2xl shadow-xl transition transform hover:scale-105 text-xs uppercase tracking-wider"
          >
            Explore Community Posts
          </button>
        </div>
      </section>

      {/* 2. Core Focus Cards */}
      <section className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Card 1 */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-xl transition flex flex-col justify-between text-center group">
            <div className="overflow-hidden rounded-2xl mb-4 h-48 bg-slate-100">
              <img 
                src="https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=600&q=80" 
                alt="Education Support" 
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Education Care</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-6">
                Directly providing textbooks, uniforms, and fee support for children entering school.
              </p>
            </div>
            <button 
              onClick={() => setActiveTab('helpboard')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-xs tracking-wider uppercase transition shadow-md"
            >
              Learn More
            </button>
          </div>

          {/* Card 2 */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-xl transition flex flex-col justify-between text-center group">
            <div className="overflow-hidden rounded-2xl mb-4 h-48 bg-slate-100">
              <img 
                src="https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=600&q=80" 
                alt="Healthcare Support" 
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Healthcare Care</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-6">
                Assisting senior citizens and families with essential medicine drives and medical bills.
              </p>
            </div>
            <button 
              onClick={() => setActiveTab('helpboard')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-xs tracking-wider uppercase transition shadow-md"
            >
              Learn More
            </button>
          </div>

          {/* Card 3 */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-xl transition flex flex-col justify-between text-center group">
            <div className="overflow-hidden rounded-2xl mb-4 h-48 bg-slate-100">
              <img 
                src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=600&q=80" 
                alt="Community Aid" 
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Community Aid</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-6">
                Empowering neighborhoods through direct volunteer coordination and in-kind donation drives.
              </p>
            </div>
            <button 
              onClick={() => setActiveTab('helpboard')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-xs tracking-wider uppercase transition shadow-md"
            >
              Learn More
            </button>
          </div>

        </div>
      </section>

      {/* 3. Photo Gallery */}
      <section className="max-w-7xl mx-auto px-6 py-8">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-black text-slate-900 mb-2">Transforming Lives</h2>
          <p className="text-slate-500 text-sm">Real impact stories and community drives captured in action.</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <img src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=400&q=80" alt="Impact 1" className="rounded-2xl h-44 w-full object-cover shadow-sm hover:opacity-90 transition" />
          <img src="https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=400&q=80" alt="Impact 2" className="rounded-2xl h-44 w-full object-cover shadow-sm hover:opacity-90 transition" />
          <img src="https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=400&q=80" alt="Impact 3" className="rounded-2xl h-44 w-full object-cover shadow-sm hover:opacity-90 transition" />
          <img src="https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=400&q=80" alt="Impact 4" className="rounded-2xl h-44 w-full object-cover shadow-sm hover:opacity-90 transition" />
        </div>
      </section>

      {/* 4. About Us Banner */}
      <section className="max-w-7xl mx-auto px-6">
        <div className="bg-amber-400/90 rounded-3xl p-8 md:p-12 grid grid-cols-1 md:grid-cols-2 gap-8 items-center shadow-lg">
          <div>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">About Us</h2>
            <p className="text-slate-900 text-sm md:text-base leading-relaxed mb-6 font-medium">
              SparshSetu was created to ensure grassroots help reaches everyone. By linking people directly via shared contact details and public discussion threads, we remove delays and build trust.
            </p>
            <button 
              onClick={() => setActiveTab('helpboard')}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-xl text-xs uppercase tracking-wider transition shadow-md"
            >
              Contribute Now
            </button>
          </div>
          <div className="flex justify-center text-8xl text-blue-900/80">
            <i className="fas fa-people-holding"></i>
          </div>
        </div>
      </section>

      {/* 5. Contact Form */}
      <section className="max-w-3xl mx-auto px-6 py-8">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm text-center">
          <h2 className="text-2xl font-black text-slate-900 mb-2">Contact Us</h2>
          <p className="text-xs text-slate-500 mb-6">Have inquiries, suggestions, or want to collaborate?</p>

          <form onSubmit={(e) => { e.preventDefault(); alert('Message sent!'); }} className="space-y-4 text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input type="text" placeholder="Name" required className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600" />
              <input type="email" placeholder="Email" required className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600" />
            </div>
            <input type="tel" placeholder="Phone" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600" />
            <textarea rows="3" placeholder="Message" required className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600"></textarea>
            
            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-xs uppercase tracking-wider transition shadow-md">
              Send Message
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}