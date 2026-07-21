import React, { useState } from 'react';

export default function HelpBoard() {
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  const [posts, setPosts] = useState([
    {
      id: 1,
      author: 'Sunita Patil',
      role: 'Parent',
      category: 'Education',
      location: 'Pune, Maharashtra',
      phone: '+91 98220 12345',
      email: 'sunita.patil@gmail.com',
      time: '2 hours ago',
      title: 'Seeking Grade 8 textbooks & stationery set',
      description: 'My daughter is entering 8th grade this term. Looking for direct donation of used textbooks or stationery supplies for her school year.',
      comments: [
        { id: 101, user: 'Ramesh K.', avatarBg: 'bg-emerald-500', text: 'I have 8th grade science and math books in good condition. Called Sunita tai to arrange delivery!' },
      ],
    },
    {
      id: 2,
      author: 'Aakash Shinde',
      role: 'Volunteer',
      category: 'Healthcare',
      location: 'Nashik, Maharashtra',
      phone: '+91 94231 67890',
      email: 'aakash.shinde@outlook.com',
      time: '5 hours ago',
      title: 'Blood pressure & diabetes medicine support for seniors',
      description: 'Coordinating a local monthly medicine drive for elderly residents who need regular prescription refills.',
      comments: [
        { id: 102, user: 'Dr. Priya V.', avatarBg: 'bg-indigo-500', text: 'Please email the prescription list to my clinic. We can sponsor the essential supplies.' },
      ],
    },
  ]);

  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [newPost, setNewPost] = useState({ author: '', category: 'Education', location: '', phone: '', email: '', title: '', description: '' });
  const [commentInput, setCommentInput] = useState({});

  const handleCreatePost = (e) => {
    e.preventDefault();
    if (!newPost.author || !newPost.phone || !newPost.title) return;

    setPosts([
      { id: Date.now(), ...newPost, time: 'Just now', comments: [] },
      ...posts,
    ]);

    setShowNewPostModal(false);
    setNewPost({ author: '', category: 'Education', location: '', phone: '', email: '', title: '', description: '' });
  };

  const handleAddComment = (postId) => {
    const text = commentInput[postId];
    if (!text || !text.trim()) return;

    const colors = ['bg-indigo-500', 'bg-rose-500', 'bg-amber-500', 'bg-teal-500'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    setPosts(
      posts.map((post) => {
        if (post.id === postId) {
          return {
            ...post,
            comments: [...post.comments, { id: Date.now(), user: 'Kind Supporter', avatarBg: randomColor, text }],
          };
        }
        return post;
      })
    );

    setCommentInput({ ...commentInput, [postId]: '' });
  };

  const filteredPosts = posts.filter((post) => {
    const matchesFilter = activeFilter === 'All' || post.category === activeFilter;
    const matchesSearch =
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.author.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <i className="fas fa-heart text-rose-500"></i> Community Board
          </h2>
          <p className="text-slate-600 text-xs mt-1">Browse posts, connect via phone/email, and offer direct support.</p>
        </div>

        <button
          onClick={() => setShowNewPostModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-indigo-500/20 transition transform hover:-translate-y-0.5 text-xs flex items-center gap-2"
        >
          <i className="fas fa-plus"></i> Post a Need
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 mb-8 justify-between items-center bg-white/90 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex gap-2">
          {['All', 'Education', 'Healthcare'].map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveFilter(cat)}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition ${
                activeFilter === cat
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <i className="fas fa-search absolute left-3.5 top-3 text-slate-400 text-xs"></i>
          <input
            type="text"
            placeholder="Search location or cause..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* 2-Column Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredPosts.map((post) => (
          <div
            key={post.id}
            className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-3xl shadow-sm hover:shadow-lg transition p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-tr from-indigo-600 to-rose-500 text-white rounded-full flex items-center justify-center font-bold text-sm shadow-md">
                    {post.author.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{post.author}</h4>
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <i className="fas fa-location-dot text-rose-500"></i> {post.location} • {post.time}
                    </span>
                  </div>
                </div>

                <span className={`text-[11px] font-bold px-3 py-1 rounded-full ${
                  post.category === 'Education' 
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' 
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}>
                  {post.category}
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-800 mb-2">{post.title}</h3>
              <p className="text-slate-600 text-xs leading-relaxed mb-5">{post.description}</p>
            </div>

            <div>
              {/* Direct Contact Bar */}
              <div className="bg-gradient-to-r from-indigo-50/60 via-slate-50 to-rose-50/50 border border-indigo-100 rounded-2xl p-3.5 mb-4 flex flex-wrap gap-2 items-center justify-between text-xs">
                <div className="flex flex-col">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <i className="fas fa-phone text-emerald-600"></i> {post.phone}
                  </span>
                  {post.email && (
                    <span className="text-slate-500 text-[11px] flex items-center gap-1 mt-0.5">
                      <i className="fas fa-envelope text-indigo-500"></i> {post.email}
                    </span>
                  )}
                </div>

                <a
                  href={`tel:${post.phone}`}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs transition shadow-sm"
                >
                  Call to Verify
                </a>
              </div>

              {/* Comments Thread */}
              <div className="border-t border-slate-100 pt-3">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  <i className="fas fa-comments text-indigo-500 mr-1"></i> Comments ({post.comments.length})
                </span>

                <div className="space-y-2 mb-3 max-h-36 overflow-y-auto">
                  {post.comments.map((comment) => (
                    <div key={comment.id} className="flex gap-2 items-start bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
                      <div className={`w-5 h-5 rounded-full text-white ${comment.avatarBg || 'bg-slate-600'} flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5`}>
                        {comment.user.charAt(0)}
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 mr-1.5">{comment.user}:</span>
                        <span className="text-slate-600">{comment.text}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Offer help or comment..."
                    value={commentInput[post.id] || ''}
                    onChange={(e) => setCommentInput({ ...commentInput, [post.id]: e.target.value })}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    onClick={() => handleAddComment(post.id)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs transition shadow-sm"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* CREATE NEW POST MODAL */}
      {showNewPostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white border border-slate-200 p-6 rounded-3xl w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Post a Request</h3>
              <button onClick={() => setShowNewPostModal(false)} className="text-slate-400 hover:text-slate-600">
                <i className="fas fa-times"></i>
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase">Your Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Sunita Patil"
                  value={newPost.author}
                  onChange={(e) => setNewPost({ ...newPost, author: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Phone Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98220..."
                    value={newPost.phone}
                    onChange={(e) => setNewPost({ ...newPost, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none mt-1"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Email (Optional)</label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    value={newPost.email}
                    onChange={(e) => setNewPost({ ...newPost, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Category</label>
                  <select
                    value={newPost.category}
                    onChange={(e) => setNewPost({ ...newPost, category: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none mt-1"
                  >
                    <option value="Education">Education</option>
                    <option value="Healthcare">Healthcare</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Location</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Pune"
                    value={newPost.location}
                    onChange={(e) => setNewPost({ ...newPost, location: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase">Title / Summary</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., School fees or medicine support"
                  value={newPost.title}
                  onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none mt-1"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase">Details</label>
                <textarea
                  rows="3"
                  placeholder="Describe the exact assistance required..."
                  value={newPost.description}
                  onChange={(e) => setNewPost({ ...newPost, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none mt-1"
                ></textarea>
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl transition text-xs shadow-md mt-2"
              >
                Publish Request
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}