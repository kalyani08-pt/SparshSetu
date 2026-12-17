import React, { useState } from 'react';

const examples = [
  ['Education', 'Books for a reading room', 'A neighbourhood reading club needs ten storybooks for its weekend sessions.', 'I can bring five books on Saturday.'],
  ['Healthcare', 'Transport for a community clinic', 'Volunteers are organising a shuttle for a free eye check-up camp.', 'I can help coordinate the pickup times.'],
  ['Essentials', 'Blankets for the winter drive', 'A local shelter is collecting clean blankets and bedsheets.', 'Our group can sort the donations.']
];

export default function Preview({ tab, setTab, status, retry }) {
  const [filter, setFilter] = useState('All');
  const scanner = tab === 'scanner';
  return <section className="max-w-6xl mx-auto px-5 py-8" aria-label="Public preview">
    <div className="bg-white border border-indigo-100 shadow-sm rounded-3xl p-6 mb-6">
      <p className="text-xs font-bold tracking-widest text-indigo-700 uppercase">Read-only demo</p>
      <h2 className="text-2xl font-black mt-2">{scanner ? 'AI Document Portal' : 'Community requests'}</h2>
      <p className="text-slate-600 text-sm mt-2">These examples are fictional. To access real posts or process documents, message Kalyani Patil privately on LinkedIn for an invitation.</p>
      {['restricted', 'error'].includes(status) && <p role="status" className="mt-3 text-sm">
        {status === 'restricted' ? 'This account has preview access only.' : 'We could not verify your access.'}
        <button className="ml-2 underline text-blue-700" onClick={retry}>Check again</button>
      </p>}
      <button className="mt-4 font-bold text-blue-700 text-sm" onClick={() => setTab(scanner ? 'helpboard' : 'scanner')}>
        {scanner ? 'Explore community posts' : 'Preview the document portal'} →
      </button>
    </div>
    {scanner ? <div className="rounded-3xl p-6 bg-slate-900 text-white">
      <h3 className="font-bold text-lg">Sample document review</h3>
      <p className="my-3 text-sm text-slate-300">Members can extract text, review fields and create a PDF. This preview uses fixed examples. No files are uploaded.</p>
      <dl className="grid sm:grid-cols-3 gap-3">
        {[['Document','School fee receipt'],['Applicant','Demo Student'],['Fee','₹2,400']].map(([k,v]) =>
          <div key={k} className="rounded-xl p-4 bg-slate-800"><dt className="text-xs text-indigo-200">{k}</dt><dd className="mt-1 font-bold">{v}</dd></div>)}
      </dl>
    </div> : <>
      <div className="flex flex-wrap gap-2 mb-5">
        {['All', ...examples.map(row => row[0])].map(name =>
          <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}
            className={'px-4 py-2 text-sm rounded-full font-semibold ' + (filter === name ? 'bg-blue-600 text-white' : 'bg-white text-slate-700')}>{name}</button>)}
      </div>
      <div className="grid md:grid-cols-3 gap-5">
        {examples.filter(([name]) => filter === 'All' || filter === name).map(([name,title,body,reply]) =>
          <article key={name} className="p-6 bg-white rounded-2xl border border-slate-200">
            <span className="font-bold text-xs text-rose-700">{name}</span>
            <h3 className="text-lg font-bold my-3">{title}</h3>
            <p className="text-sm text-slate-600">{body}</p>
            <details className="mt-4 text-sm"><summary className="cursor-pointer text-blue-700 font-semibold">Sample reply</summary><p className="mt-2">{reply}</p></details>
          </article>)}
      </div>
    </>}
  </section>;
}
