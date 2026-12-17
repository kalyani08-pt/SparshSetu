import { createPortal } from 'react-dom';
import React, { useState, useEffect, useRef } from 'react';
import { useUser, useAuth } from '@clerk/react';

const EMPTY_POST = {
  category: 'Education',
  location: '',
  phone: '',
  email: '',
  title: '',
  description: ''
};

const INPUT_STYLE =
  'w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none mt-1';

const LABEL_STYLE =
  'text-[11px] font-bold text-slate-500 uppercase';

export default function HelpBoard() {
  const { user } = useUser();
  const { getToken } = useAuth();

  // STATE MANAGEMENT
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notification, setNotification] = useState('');

  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [newPost, setNewPost] = useState({ ...EMPTY_POST });
  const [commentInput, setCommentInput] = useState({});

  const [isPublishing, setIsPublishing] = useState(false);
  const [sendingComments, setSendingComments] = useState({});

  // DUPLICATE SUBMISSION PROTECTION
  const publishingLock = useRef(false);
  const commentLocks = useRef(new Set());

  // FORMAT COMMENT
  const formatComment = (comment) => ({
    id: comment.id,
    user: comment.full_name || 'Kind Supporter',
    avatarBg: 'bg-indigo-500',
    text: comment.content
  });

  // FORMAT TIME
  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // ==========================================
  // 1. FETCH POSTS AND COMMENTS IN ONE REQUEST
  // ==========================================

  const fetchPosts = async () => {
    try {
      setLoading(true);
      setLoadError('');

      const token = await getToken();
      if (!token) throw new Error('Please sign in again.');
      const res = await fetch('/api/posts', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store'
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error('Unable to retrieve posts.');
      }

      // Comments are now included in the backend response.
      // No separate API calls are required.

      const formattedPosts = result.data.map((p) => {
        const locationMatch = p.description?.match(
          /\|\s*Location:\s*([^|]*)/
        );

        return {
          id: p.id,
          author: p.full_name || 'Anonymous User',
          category: p.category || 'Education',
          location: locationMatch?.[1]?.trim() || 'Maharashtra',
          time: formatTime(p.created_at),
          title: p.title,
          description: p.description,
          comments: Array.isArray(p.comments)
            ? p.comments.map(formatComment)
            : []
        };
      });

      setPosts(formattedPosts);

    } catch (err) {
      console.error('Error loading posts:', err);

      setLoadError(
        'Unable to load community posts. Please try again.'
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // AUTOMATICALLY DISMISS NOTIFICATIONS
  useEffect(() => {
    if (!notification) return;

    const timer = setTimeout(() => {
      setNotification('');
    }, 4000);

    return () => clearTimeout(timer);
  }, [notification]);

  // ==========================================
  // 2. CREATE A NEW POST
  // ==========================================

  const handleCreatePost = async (e) => {
    e.preventDefault();

    if (publishingLock.current || loading) return;

    if (!user) {
      alert('Please sign in to create a post!');
      return;
    }

    if (
      !newPost.title.trim() ||
      !newPost.description.trim() ||
      !newPost.location.trim() ||
      !newPost.phone.trim()
    ) {
      alert('Please complete all required fields.');
      return;
    }

    publishingLock.current = true;
    setIsPublishing(true);

    const payload = {
      title: newPost.title.trim(),
      category: newPost.category,
      description:
        `${newPost.description.trim()} | ` +
        `Location: ${newPost.location.trim()} | ` +
        `Phone: ${newPost.phone.trim()} | ` +
        `Email: ${newPost.email.trim()}`
    };

    try {
      const token = await getToken();

      if (!token) {
        alert('Please sign in again.');
        return;
      }

      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to publish post.');
        return;
      }

      // UPDATE THE INTERFACE WITHOUT RELOADING ALL POSTS

      const createdPost = {
        id: data.post_id,
        author:
          user.fullName ||
          user.username ||
          'Anonymous User',
        category: newPost.category,
        location: newPost.location.trim(),
        time: formatTime(new Date()),
        title: payload.title,
        description: payload.description,
        comments: []
      };

      setPosts(prev => [
        createdPost,
        ...prev.filter(p => p.id !== createdPost.id)
      ]);

      setShowNewPostModal(false);
      setNewPost({ ...EMPTY_POST });

      setActiveFilter('All');
      setSearchTerm('');

      setNotification(
        'Your request was published successfully!'
      );

    } catch (err) {
      console.error('Error publishing post:', err);

      alert(
        'Unable to confirm submission. Refresh the page before retrying.'
      );

    } finally {
      publishingLock.current = false;
      setIsPublishing(false);
    }
  };

  // ==========================================
  // 3. ADD COMMENT USING ONE API REQUEST
  // ==========================================

  const handleAddComment = async (postId) => {
    if (commentLocks.current.has(postId) || loading) {
      return;
    }

    if (!user) {
      alert('Please sign in to leave a comment!');
      return;
    }

    const text = commentInput[postId]?.trim();

    if (!text) return;

    commentLocks.current.add(postId);

    setSendingComments(prev => ({
      ...prev,
      [postId]: true
    }));

    let commentSaved = false;

    try {
      const token = await getToken();

      if (!token) {
        alert('Please sign in again.');
        return;
      }

      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          post_id: postId,
          content: text
        })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to send comment.');
        return;
      }

      commentSaved = true;

      setCommentInput(prev => ({
        ...prev,
        [postId]: ''
      }));

      // BACKEND NOW RETURNS THE SAVED COMMENT DIRECTLY

      if (data.data && data.data.id != null) {
        const createdComment = formatComment(data.data);

        setPosts(prev =>
          prev.map(post =>
            post.id === postId
              ? {
                  ...post,
                  comments: [
                    ...post.comments.filter(
                      c => c.id !== createdComment.id
                    ),
                    createdComment
                  ]
                }
              : post
          )
        );

        setNotification('Comment sent successfully!');

      } else {
        setNotification(
          'Comment saved. Refresh the page to view it.'
        );
      }

    } catch (err) {
      console.error('Error sending comment:', err);

      if (commentSaved) {
        setNotification(
          'Comment saved. Refresh the page to view it.'
        );
      } else {
        alert(
          'Unable to confirm comment submission. Refresh before retrying.'
        );
      }

    } finally {
      commentLocks.current.delete(postId);

      setSendingComments(prev => ({
        ...prev,
        [postId]: false
      }));
    }
  };

  // ==========================================
  // 4. SEARCH AND FILTER
  // ==========================================

  const filteredPosts = posts.filter((post) => {
    const matchesFilter =
      activeFilter === 'All' ||
      post.category === activeFilter;

    const term = searchTerm.toLowerCase().trim();

    const matchesSearch =
      (post.title || '').toLowerCase().includes(term) ||
      (post.location || '').toLowerCase().includes(term) ||
      (post.author || '').toLowerCase().includes(term) ||
      (post.description || '').toLowerCase().includes(term);

    return matchesFilter && matchesSearch;
  });

  const updateField = (field, value) => {
    setNewPost(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // ==========================================
  // 5. COMMUNITY BOARD INTERFACE
  // ==========================================

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">

      {/* SUCCESS NOTIFICATION */}

      {notification && (
        <div
          role="status"
          className="fixed top-24 right-6 z-[70] bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 text-sm font-semibold max-w-[90vw]"
        >
          <i className="fas fa-check-circle"></i>

          {notification}

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotification('')}
            className="ml-3 text-white hover:text-emerald-100"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>
      )}

      {/* HEADER */}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">

        <div>
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">

            <i className="fas fa-heart text-rose-500"></i>

            Community Board

          </h2>

          <p className="text-slate-600 text-xs mt-1">
            Browse posts, connect via phone/email,
            and offer direct support.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || isPublishing}
          onClick={() => {
            if (!user) {
              alert('Please sign in to create a post!');
              return;
            }
            setShowNewPostModal(true);
          }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-indigo-500/20 transition transform hover:-translate-y-0.5 text-xs flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <i className="fas fa-plus"></i>

          Post a Need

        </button>

      </div>

      {/* FILTERS AND SEARCH */}

      <div className="flex flex-col md:flex-row gap-3 mb-8 justify-between items-center bg-white/90 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">

        <div className="flex gap-2">

          {['All', 'Education', 'Healthcare'].map(cat => (
            <button
              type="button"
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
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
          />

        </div>

      </div>

      {/* LOADING STATE */}

      {loading ? (

        <div className="text-center py-12 text-slate-500 text-xs font-bold">

          <i className="fas fa-spinner fa-spin mr-2 text-indigo-600"></i>

          Connecting to SparshSetu Cloud Database...

          <p className="font-normal mt-2 text-slate-400">
            The cloud database may take a moment to respond.
          </p>

        </div>

      ) : loadError ? (

        <div className="text-center py-12">

          <p className="text-rose-600 text-sm font-semibold mb-4">
            {loadError}
          </p>

          <button
            type="button"
            onClick={fetchPosts}
            disabled={
              isPublishing ||
              Object.values(sendingComments).some(Boolean)
            }
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50"
          >
            <i className="fas fa-redo mr-2"></i>
            Try Again
          </button>

        </div>

      ) : filteredPosts.length === 0 ? (

        <div className="text-center py-12 text-slate-500 text-xs">
          {posts.length === 0
            ? 'No requests found. Click "Post a Need" to create a community request!'
            : 'No requests match your search or filter.'}
        </div>

      ) : (

        /* COMMUNITY POST CARDS */

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {filteredPosts.map(post => (

            <div
              key={post.id}
              className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-3xl shadow-sm hover:shadow-lg transition p-6 flex flex-col justify-between"
            >

              <div>

                {/* AUTHOR INFORMATION */}

                <div className="flex justify-between items-center mb-4">

                  <div className="flex items-center gap-3">

                    <div className="w-10 h-10 bg-gradient-to-tr from-indigo-600 to-rose-500 text-white rounded-full flex items-center justify-center font-bold text-sm shadow-md">
                      {post.author.charAt(0)}
                    </div>

                    <div>

                      <h4 className="text-sm font-bold text-slate-900">
                        {post.author}
                      </h4>

                      <span className="text-[11px] text-slate-500 flex items-center gap-1">

                        <i className="fas fa-location-dot text-rose-500"></i>

                        {post.location} • {post.time}

                      </span>

                    </div>

                  </div>

                  {/* CATEGORY */}

                  <span
                    className={`text-[11px] font-bold px-3 py-1 rounded-full ${
                      post.category === 'Education'
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {post.category}
                  </span>

                </div>

                {/* POST CONTENT */}

                <h3 className="text-base font-bold text-slate-800 mb-2">
                  {post.title}
                </h3>

                <p className="text-slate-600 text-xs leading-relaxed mb-5 break-words">
                  {post.description}
                </p>

              </div>

              {/* COMMENTS */}

              <div className="border-t border-slate-100 pt-3">

                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">

                  <i className="fas fa-comments text-indigo-500 mr-1"></i>

                  Comments ({post.comments.length})

                </span>

                <div className="space-y-2 mb-3 max-h-36 overflow-y-auto">

                  {post.comments.map(comment => (

                    <div
                      key={comment.id}
                      className="flex gap-2 items-start bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs"
                    >

                      <div
                        className={`w-5 h-5 rounded-full text-white ${
                          comment.avatarBg || 'bg-slate-600'
                        } flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5`}
                      >
                        {comment.user.charAt(0)}
                      </div>

                      <div className="min-w-0 break-words">

                        <span className="font-bold text-slate-800 mr-1.5">
                          {comment.user}:
                        </span>

                        <span className="text-slate-600">
                          {comment.text}
                        </span>

                      </div>

                    </div>

                  ))}

                </div>

                {/* COMMENT INPUT AND SEND BUTTON */}

                <div className="flex gap-2">

                  <input
                    type="text"
                    placeholder="Offer help or comment..."
                    value={commentInput[post.id] || ''}
                    disabled={!!sendingComments[post.id]}
                    onChange={e =>
                      setCommentInput(prev => ({
                        ...prev,
                        [post.id]: e.target.value
                      }))
                    }
                    onKeyDown={e => {
                      if (
                        e.key === 'Enter' &&
                        !e.nativeEvent.isComposing
                      ) {
                        e.preventDefault();
                        handleAddComment(post.id);
                      }
                    }}
                    className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() => handleAddComment(post.id)}
                    disabled={
                      !!sendingComments[post.id] ||
                      loading ||
                      !(commentInput[post.id] || '').trim()
                    }
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >

                    {sendingComments[post.id] ? (
                      <>
                        <i className="fas fa-spinner fa-spin mr-1"></i>
                        Sending...
                      </>
                    ) : 'Send'}

                  </button>

                </div>

              </div>

            </div>

          ))}

        </div>

      )}

      {/* CREATE POST MODAL */}

      {showNewPostModal && createPortal(

        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="post-modal-title"
            className="bg-white border border-slate-200 p-6 rounded-3xl w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto"
          >

            <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-3">

              <h3
                id="post-modal-title"
                className="text-base font-bold text-slate-900"
              >
                Post a Request
              </h3>

              <button
                type="button"
                aria-label="Close"
                disabled={isPublishing}
                onClick={() => setShowNewPostModal(false)}
                className="text-slate-400 hover:text-slate-600 disabled:opacity-40"
              >
                <i className="fas fa-times"></i>
              </button>

            </div>

            <form onSubmit={handleCreatePost}>

              <fieldset
                disabled={isPublishing}
                className="space-y-3 disabled:opacity-70"
              >

                {/* CONTACT INFORMATION */}

                <div className="grid grid-cols-2 gap-2">

                  <div>
                    <label className={LABEL_STYLE}>
                      Phone Number
                    </label>

                    <input
                      type="tel"
                      required
                      placeholder="+91 98220..."
                      value={newPost.phone}
                      onChange={e =>
                        updateField('phone', e.target.value)
                      }
                      className={INPUT_STYLE}
                    />
                  </div>

                  <div>
                    <label className={LABEL_STYLE}>
                      Email (Optional)
                    </label>

                    <input
                      type="email"
                      placeholder="email@example.com"
                      value={newPost.email}
                      onChange={e =>
                        updateField('email', e.target.value)
                      }
                      className={INPUT_STYLE}
                    />
                  </div>

                </div>

                {/* PRIVACY NOTICE */}

                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-100 rounded-lg p-2">
                  Contact details entered here will be publicly visible.
                  Only share information you have permission to publish.
                </p>

                {/* CATEGORY AND LOCATION */}

                <div className="grid grid-cols-2 gap-2">

                  <div>
                    <label className={LABEL_STYLE}>
                      Category
                    </label>

                    <select
                      value={newPost.category}
                      onChange={e =>
                        updateField('category', e.target.value)
                      }
                      className={INPUT_STYLE}
                    >
                      <option value="Education">
                        Education
                      </option>

                      <option value="Healthcare">
                        Healthcare
                      </option>

                    </select>
                  </div>

                  <div>
                    <label className={LABEL_STYLE}>
                      Location
                    </label>

                    <input
                      type="text"
                      required
                      placeholder="e.g., Pune"
                      value={newPost.location}
                      onChange={e =>
                        updateField('location', e.target.value)
                      }
                      className={INPUT_STYLE}
                    />
                  </div>

                </div>

                {/* TITLE */}

                <div>
                  <label className={LABEL_STYLE}>
                    Title / Summary
                  </label>

                  <input
                    type="text"
                    required
                    maxLength={255}
                    placeholder="e.g., School fees or medicine support"
                    value={newPost.title}
                    onChange={e =>
                      updateField('title', e.target.value)
                    }
                    className={INPUT_STYLE}
                  />
                </div>

                {/* DESCRIPTION */}

                <div>
                  <label className={LABEL_STYLE}>
                    Details
                  </label>

                  <textarea
                    rows="3"
                    required
                    placeholder="Describe the exact assistance required..."
                    value={newPost.description}
                    onChange={e =>
                      updateField('description', e.target.value)
                    }
                    className={INPUT_STYLE}
                  />
                </div>

              </fieldset>

              {/* PUBLISH BUTTON */}

              <button
                type="submit"
                disabled={isPublishing || loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl transition text-xs shadow-md mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
              >

                {isPublishing ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Publishing...
                  </>
                ) : 'Publish Request'}

              </button>

              {isPublishing && (
                <p className="text-center text-[11px] text-slate-500 mt-3">
                  Saving your request to the cloud database.
                  Please do not close this window.
                </p>
              )}

            </form>

          </div>

                </div>,
        document.body
      )}

    </div>

  );
}