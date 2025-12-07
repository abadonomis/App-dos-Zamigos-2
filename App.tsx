import React, { useState, useEffect, useRef } from 'react';
import ImageUploader from './components/ImageUploader';
import Button from './components/Button';
import PostCard from './components/PostCard';
import AuthScreen from './components/AuthScreen';
import { fileToBase64 } from './services/geminiService';
import { 
  createPost, 
  getPosts, 
  toggleReaction, 
  deletePost, 
  getCurrentSession, 
  logoutUser, 
  addComment,
  getUserNotifications,
  markNotificationsAsRead,
  getUserById,
  updateUserAvatar
} from './services/storageService';
import { AnalysisState, ImageFile, Post, User, Notification } from './types';

type View = 'FEED' | 'UPLOAD' | 'PROFILE' | 'NOTIFICATIONS';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<View>('FEED');
  const [posts, setPosts] = useState<Post[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  // Profile Viewing State
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const profileInputRef = useRef<HTMLInputElement>(null);

  // Upload State
  const [currentFile, setCurrentFile] = useState<ImageFile | null>(null);
  const [analysisState, setAnalysisState] = useState<AnalysisState>({
    isLoading: false,
    result: null,
    error: null,
  });
  const [caption, setCaption] = useState('');

  // Check session on mount
  useEffect(() => {
    const session = getCurrentSession();
    if (session) {
      setCurrentUser(session);
      setViewingProfileId(session.id); // Default to viewing self on profile tab
    }
  }, []);

  // Load posts when view changes or login happens
  useEffect(() => {
    if (currentUser) {
      refreshData();
    }
  }, [currentView, currentUser, viewingProfileId]);

  const refreshData = () => {
    setPosts(getPosts());
    if (currentUser) {
      setNotifications(getUserNotifications(currentUser.id));
      // Reload current user session data (in case avatar changed)
      const session = getCurrentSession();
      if (session) setCurrentUser(session);
    }
  };

  const handleLogout = () => {
    logoutUser();
    setCurrentUser(null);
  };

  const handleFileSelect = async (file: File) => {
    try {
      const previewUrl = URL.createObjectURL(file);
      const base64 = await fileToBase64(file);
      
      setCurrentFile({
        file,
        previewUrl,
        base64,
        mimeType: file.type
      });
      
      // Reset state
      setAnalysisState({ isLoading: false, result: null, error: null });
      setCaption('');
    } catch (e) {
      console.error("Error processing file", e);
      setAnalysisState(prev => ({ ...prev, error: "Erro ao processar o arquivo de imagem." }));
    }
  };

  const handleRemoveFile = () => {
    if (currentFile?.previewUrl) {
      URL.revokeObjectURL(currentFile.previewUrl);
    }
    setCurrentFile(null);
    setAnalysisState({ isLoading: false, result: null, error: null });
  };

  const handlePublish = () => {
    if (!currentFile || !currentUser) return;

    createPost(currentUser, {
      imageUrl: currentFile.base64,
      caption: caption,
    });

    handleRemoveFile(); 
    setCurrentView('FEED'); 
  };

  const handleReaction = (id: string, type: 'like' | 'dislike') => {
    toggleReaction(id, type);
    refreshData(); 
  };

  const handleAddComment = (postId: string, text: string) => {
    if (!currentUser) return;
    addComment(postId, currentUser, text);
    refreshData();
  };

  const handleDelete = (id: string) => {
    if (confirm("Tem certeza que deseja excluir este post?")) {
      deletePost(id);
      refreshData();
    }
  };

  const handleNotificationsClick = () => {
    if (currentUser) {
      markNotificationsAsRead(currentUser.id);
      refreshData(); 
      setCurrentView('NOTIFICATIONS');
    }
  };

  // --- Profile Logic ---
  const handleUserClick = (userId: string) => {
    setViewingProfileId(userId);
    setCurrentView('PROFILE');
    window.scrollTo(0, 0);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0 && currentUser) {
      const file = e.target.files[0];
      try {
        const base64 = await fileToBase64(file);
        const updatedUser = updateUserAvatar(currentUser.id, base64);
        if (updatedUser) {
          setCurrentUser(updatedUser); // Update local state
          refreshData(); // Updates posts with new avatar
        }
      } catch (err) {
        alert("Erro ao atualizar foto de perfil.");
      }
    }
  };

  // If not logged in, show Auth Screen
  if (!currentUser) {
    return <AuthScreen onLoginSuccess={setCurrentUser} />;
  }

  const unreadNotifications = notifications.filter(n => !n.isRead).length;

  // --- Render Functions ---

  const renderNav = () => (
    <nav className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 z-50 md:sticky md:top-16 md:border-t-0 md:bg-transparent md:w-auto">
      <div className="flex justify-around md:justify-start md:flex-col md:gap-4 md:h-[calc(100vh-5rem)] md:py-6 p-3">
        <button 
          onClick={() => setCurrentView('FEED')}
          className={`flex items-center gap-3 px-4 py-2 rounded-xl transition-colors ${currentView === 'FEED' ? 'text-indigo-600 bg-indigo-50' : 'text-gray-500 hover:bg-gray-100'}`}
        >
          <svg className="w-6 h-6" fill={currentView === 'FEED' ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <span className="hidden md:inline font-medium">Feed Global</span>
        </button>

        <button 
          onClick={() => setCurrentView('UPLOAD')}
          className={`flex items-center gap-3 px-4 py-2 rounded-xl transition-colors ${currentView === 'UPLOAD' ? 'text-indigo-600 bg-indigo-50' : 'text-gray-500 hover:bg-gray-100'}`}
        >
          <svg className="w-6 h-6" fill={currentView === 'UPLOAD' ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span className="hidden md:inline font-medium">Nova Postagem</span>
        </button>

        <button 
          onClick={handleNotificationsClick}
          className={`flex items-center gap-3 px-4 py-2 rounded-xl transition-colors relative ${currentView === 'NOTIFICATIONS' ? 'text-indigo-600 bg-indigo-50' : 'text-gray-500 hover:bg-gray-100'}`}
        >
          <div className="relative">
            <svg className="w-6 h-6" fill={currentView === 'NOTIFICATIONS' ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </div>
          <span className="hidden md:inline font-medium">Notificações</span>
        </button>

        <button 
          onClick={() => {
            setViewingProfileId(currentUser?.id || null);
            setCurrentView('PROFILE');
          }}
          className={`flex items-center gap-3 px-4 py-2 rounded-xl transition-colors ${currentView === 'PROFILE' && viewingProfileId === currentUser?.id ? 'text-indigo-600 bg-indigo-50' : 'text-gray-500 hover:bg-gray-100'}`}
        >
          <svg className="w-6 h-6" fill={currentView === 'PROFILE' && viewingProfileId === currentUser?.id ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <span className="hidden md:inline font-medium">Meu Perfil</span>
        </button>

        <hr className="my-2 border-gray-200 hidden md:block" />
        
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-2 rounded-xl transition-colors text-red-500 hover:bg-red-50"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span className="hidden md:inline font-medium">Sair</span>
        </button>
      </div>
    </nav>
  );

  const renderUploadView = () => (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Criar Nova Postagem</h2>
        
        {!currentFile ? (
          <ImageUploader onFileSelect={handleFileSelect} />
        ) : (
          <div className="space-y-6 animate-fade-in">
            {/* Preview Area */}
            <div className="relative group rounded-lg overflow-hidden border border-gray-200 bg-gray-50 aspect-square sm:aspect-video lg:aspect-square flex items-center justify-center max-h-[400px] mx-auto">
              <img 
                src={currentFile.previewUrl} 
                alt="Preview" 
                className="max-h-full max-w-full object-contain"
              />
              <div className="absolute top-2 right-2">
                <button 
                  onClick={handleRemoveFile}
                  className="bg-black/50 hover:bg-black/70 text-white p-2 rounded-full backdrop-blur-sm transition-all"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            </div>

            {/* Caption & Publish - Simplified Layout */}
            <div className="space-y-4 max-w-2xl mx-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Legenda</label>
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-3"
                  rows={3}
                  placeholder="Escreva algo sobre esta imagem..."
                />
              </div>
              <Button 
                onClick={handlePublish}
                className="w-full"
                disabled={analysisState.isLoading}
              >
                Publicar como {currentUser?.name}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderFeedView = () => {
    return (
      <div className="space-y-6 pb-20 md:pb-0 max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Feed Global</h2>
          <span className="text-sm text-gray-500">{posts.length} postagens</span>
        </div>

        {posts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <p className="text-gray-500">Nenhuma postagem encontrada no feed global.</p>
            <Button variant="secondary" className="mt-4" onClick={() => setCurrentView('UPLOAD')}>Seja o primeiro a postar!</Button>
          </div>
        ) : (
          posts.map(post => (
            <PostCard 
              key={post.id} 
              post={post} 
              onReact={handleReaction}
              onDelete={handleDelete}
              onAddComment={handleAddComment}
              onUserClick={handleUserClick}
              currentUserId={currentUser?.id}
            />
          ))
        )}
      </div>
    );
  };

  const renderProfileView = () => {
    if (!currentUser) return null;
    
    // Determine which user to show
    const targetUserId = viewingProfileId || currentUser.id;
    const isOwnProfile = targetUserId === currentUser.id;
    
    // Fetch target user data
    let targetUser = isOwnProfile ? currentUser : getUserById(targetUserId);

    // Fallback if user deleted or not found
    if (!targetUser) {
      return (
        <div className="text-center py-12">
          <p className="text-gray-500">Usuário não encontrado.</p>
          <Button variant="secondary" onClick={() => setCurrentView('FEED')}>Voltar ao Feed</Button>
        </div>
      );
    }

    const userPosts = posts.filter(p => p.userId === targetUser?.id);
    const totalLikesReceived = userPosts.reduce((acc, curr) => acc + curr.likes, 0);

    return (
      <div className="space-y-6 pb-20 md:pb-0 max-w-2xl mx-auto">
        {/* Profile Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col items-center text-center relative">
          
          {/* Avatar Section */}
          <div className="relative group mb-4">
            <div className={`w-28 h-28 rounded-full flex items-center justify-center text-white text-4xl font-bold shadow-inner overflow-hidden ${!targetUser.avatarUrl ? 'bg-gradient-to-tr from-indigo-500 to-purple-500' : 'bg-gray-200'}`}>
              {targetUser.avatarUrl ? (
                <img src={`data:image/jpeg;base64,${targetUser.avatarUrl}`} alt={targetUser.name} className="w-full h-full object-cover" />
              ) : (
                targetUser.name.charAt(0).toUpperCase()
              )}
            </div>
            
            {/* Edit Avatar Overlay (Only for own profile) */}
            {isOwnProfile && (
              <div 
                className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity"
                onClick={() => profileInputRef.current?.click()}
              >
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
            )}
            <input 
              type="file" 
              ref={profileInputRef} 
              className="hidden" 
              accept="image/*"
              onChange={handleAvatarUpload}
            />
          </div>

          <h2 className="text-2xl font-bold text-gray-900">{targetUser.name}</h2>
          <p className="text-gray-500 mb-6">{isOwnProfile ? targetUser.email : 'Membro do Vision Social'}</p>

          <div className="flex w-full justify-center gap-8 border-t border-gray-100 pt-6">
            <div className="text-center">
              <span className="block text-2xl font-bold text-gray-900">{userPosts.length}</span>
              <span className="text-sm text-gray-500 uppercase tracking-wide">Publicações</span>
            </div>
            <div className="text-center">
              <span className="block text-2xl font-bold text-gray-900">{totalLikesReceived}</span>
              <span className="text-sm text-gray-500 uppercase tracking-wide">Curtidas</span>
            </div>
          </div>
        </div>

        {/* User Posts Section */}
        <div>
          <h3 className="text-lg font-bold text-gray-900 mb-4 px-1 flex items-center gap-2">
            <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
            {isOwnProfile ? 'Minhas Publicações' : `Publicações de ${targetUser.name}`}
          </h3>
          
          {userPosts.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-200 border-dashed">
              <p className="text-gray-500 mb-4">Este usuário ainda não fez nenhuma publicação.</p>
              {isOwnProfile && <Button onClick={() => setCurrentView('UPLOAD')}>Criar Nova Postagem</Button>}
            </div>
          ) : (
            userPosts.map(post => (
              <PostCard 
                key={post.id} 
                post={post} 
                onReact={handleReaction}
                onDelete={isOwnProfile ? handleDelete : undefined}
                onAddComment={handleAddComment}
                onUserClick={handleUserClick}
                currentUserId={currentUser.id}
              />
            ))
          )}
        </div>
      </div>
    );
  };

  const renderNotificationsView = () => (
    <div className="space-y-6 pb-20 md:pb-0 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900">Notificações</h2>
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
          </div>
          <p className="text-gray-500">Você não tem novas notificações.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {notifications.map(notification => (
            <div key={notification.id} className={`p-4 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors ${!notification.isRead ? 'bg-indigo-50/50' : ''}`}>
              <div className="flex items-start gap-3">
                
                {/* Notification Avatar */}
                <div 
                  className="mt-1 w-10 h-10 rounded-full flex-shrink-0 bg-gray-200 overflow-hidden cursor-pointer"
                  onClick={() => handleUserClick(notification.actorId)}
                >
                  {notification.actorAvatar ? (
                    <img src={`data:image/jpeg;base64,${notification.actorAvatar}`} alt={notification.actorName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                       {notification.actorName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <p className="text-sm text-gray-800">
                    <span 
                      className="font-bold cursor-pointer hover:underline"
                      onClick={() => handleUserClick(notification.actorId)}
                    >
                      {notification.actorName}
                    </span>
                    {notification.type === 'LIKE' ? ' curtiu sua publicação.' : ' comentou na sua publicação:'}
                  </p>
                  {notification.previewText && (
                    <p className="text-sm text-gray-500 mt-1 italic">"{notification.previewText}"</p>
                  )}
                  <p className="text-xs text-gray-400 mt-2">
                    {new Date(notification.timestamp).toLocaleDateString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                
                <div className={`p-1 rounded-full self-center ${notification.type === 'LIKE' ? 'text-red-500' : 'text-blue-500'}`}>
                   {notification.type === 'LIKE' ? (
                     <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                  ) : (
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18z"/></svg>
                  )}
                </div>

              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentView('FEED')}>
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">
              V
            </div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">Vision Social</h1>
          </div>
          <div className="flex items-center gap-4">
            <div 
              className="hidden md:flex items-center gap-2 cursor-pointer" 
              onClick={() => {
                setViewingProfileId(currentUser?.id || null);
                setCurrentView('PROFILE');
              }}
            >
              <div className="flex flex-col items-end">
                <span className="text-sm font-semibold text-gray-800">{currentUser?.name}</span>
                <span className="text-xs text-gray-500">Online</span>
              </div>
              <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden">
                 {currentUser?.avatarUrl ? (
                   <img src={`data:image/jpeg;base64,${currentUser.avatarUrl}`} alt="Profile" className="w-full h-full object-cover" />
                 ) : (
                   <div className="w-full h-full bg-indigo-500 flex items-center justify-center text-white text-xs font-bold">
                     {currentUser?.name.charAt(0).toUpperCase()}
                   </div>
                 )}
              </div>
            </div>
            <button onClick={handleLogout} className="md:hidden text-gray-500">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-grow max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        <div className="flex flex-col md:flex-row gap-8">
          
          {/* Sidebar Nav (Desktop) */}
          <div className="md:w-64 flex-shrink-0">
            {renderNav()}
          </div>

          {/* Content Area */}
          <div className="flex-grow">
            {currentView === 'UPLOAD' && renderUploadView()}
            {currentView === 'FEED' && renderFeedView()}
            {currentView === 'PROFILE' && renderProfileView()}
            {currentView === 'NOTIFICATIONS' && renderNotificationsView()}
          </div>
          
        </div>
      </main>
    </div>
  );
};

export default App;