import React, { useState } from 'react';
import { Post } from '../types';

interface PostCardProps {
  post: Post;
  onReact: (id: string, type: 'like' | 'dislike') => void;
  onDelete?: (id: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onUserClick: (userId: string) => void; // Novo callback
  currentUserId?: string;
}

const PostCard: React.FC<PostCardProps> = ({ post, onReact, onDelete, onAddComment, onUserClick, currentUserId }) => {
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');

  const isOwner = currentUserId === post.userId;

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (commentText.trim()) {
      onAddComment(post.id, commentText);
      setCommentText('');
    }
  };

  // Componente auxiliar para avatar
  const Avatar = ({ url, name, size = "md", onClick }: { url?: string, name: string, size?: "sm" | "md", onClick?: () => void }) => {
    const sizeClasses = size === "sm" ? "w-6 h-6 text-xs" : "w-10 h-10 text-base";
    return (
      <div 
        onClick={onClick}
        className={`${sizeClasses} rounded-full flex-shrink-0 flex items-center justify-center overflow-hidden cursor-pointer ${!url ? 'bg-gradient-to-tr from-indigo-500 to-purple-500 text-white font-bold' : 'bg-gray-200'}`}
      >
        {url ? (
          <img src={`data:image/jpeg;base64,${url}`} alt={name} className="w-full h-full object-cover" />
        ) : (
          name.charAt(0).toUpperCase()
        )}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6 animate-fade-in-up">
      {/* Header do Post */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Avatar 
            url={post.userAvatar} 
            name={post.userName} 
            onClick={() => onUserClick(post.userId)}
          />
          <div className="cursor-pointer" onClick={() => onUserClick(post.userId)}>
            <p className="font-semibold text-gray-900 text-sm hover:underline">{post.userName}</p>
            <p className="text-xs text-gray-500">{formatDate(post.timestamp)}</p>
          </div>
        </div>
        {isOwner && onDelete && (
          <button 
            onClick={() => onDelete(post.id)}
            className="text-gray-400 hover:text-red-500 transition-colors p-2"
            title="Excluir post"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>

      {/* Imagem */}
      <div className="w-full bg-gray-100 border-t border-b border-gray-100">
        <img 
          src={`data:image/jpeg;base64,${post.imageUrl}`} 
          alt="Post content" 
          className="w-full max-h-[600px] object-contain"
          loading="lazy"
        />
      </div>

      {/* Ações, Legenda e Comentários */}
      <div className="p-4">
        {/* Barra de Ações */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => onReact(post.id, 'like')}
              className={`flex items-center space-x-1 group transition-colors ${post.userReaction === 'like' ? 'text-red-500' : 'text-gray-600 hover:text-red-500'}`}
            >
              <svg className={`w-7 h-7 transform transition-transform group-active:scale-125 ${post.userReaction === 'like' ? 'fill-current' : 'fill-none'}`} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              <span className="font-medium text-sm">{post.likes}</span>
            </button>

            <button 
              onClick={() => onReact(post.id, 'dislike')}
              className={`flex items-center space-x-1 group transition-colors ${post.userReaction === 'dislike' ? 'text-indigo-600' : 'text-gray-600 hover:text-indigo-600'}`}
            >
              <svg className={`w-7 h-7 transform transition-transform group-active:scale-125 ${post.userReaction === 'dislike' ? 'fill-current' : 'fill-none'}`} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3.5H13.5A2.5 2.5 0 0116 6v4a2.5 2.5 0 01-2.5 2.5H10zM14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.264 20.5H10.5A2.5 2.5 0 018 18v-4a2.5 2.5 0 012.5-2.5h3.5z" />
              </svg>
              <span className="font-medium text-sm">{post.dislikes}</span>
            </button>

            <button 
              onClick={() => setShowComments(!showComments)}
              className="flex items-center space-x-1 text-gray-600 hover:text-indigo-600 transition-colors"
            >
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <span className="font-medium text-sm">{post.comments?.length || 0}</span>
            </button>
          </div>
        </div>

        {/* Legenda */}
        {post.caption && (
          <div className="mb-2">
            <span 
              className="font-bold text-gray-900 text-sm mr-2 cursor-pointer hover:underline"
              onClick={() => onUserClick(post.userId)}
            >
              {post.userName}
            </span>
            <span className="text-gray-800 text-sm">{post.caption}</span>
          </div>
        )}

        {/* Análise IA (Expansível) */}
        {post.aiAnalysis && (
          <div className="mt-3">
            <button 
              onClick={() => setShowAnalysis(!showAnalysis)}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              {showAnalysis ? 'Ocultar análise da IA' : 'Ver análise da IA'}
            </button>
            
            {showAnalysis && (
              <div className="mt-2 p-3 bg-indigo-50 rounded-lg text-sm text-gray-700 whitespace-pre-wrap">
                {post.aiAnalysis}
              </div>
            )}
          </div>
        )}

        {/* Seção de Comentários */}
        {showComments && (
          <div className="mt-4 border-t border-gray-100 pt-3">
             <div className="max-h-60 overflow-y-auto space-y-3 mb-3 custom-scrollbar">
              {post.comments && post.comments.length > 0 ? (
                post.comments.map(comment => (
                  <div key={comment.id} className="text-sm flex gap-2">
                    <Avatar 
                      url={comment.userAvatar} 
                      name={comment.userName} 
                      size="sm" 
                      onClick={() => onUserClick(comment.userId)}
                    />
                    <div>
                      <span 
                        className="font-bold text-gray-900 mr-2 cursor-pointer hover:underline"
                        onClick={() => onUserClick(comment.userId)}
                      >
                        {comment.userName}
                      </span>
                      <span className="text-gray-700">{comment.text}</span>
                      <p className="text-xs text-gray-400 mt-0.5">{formatDate(comment.timestamp)}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-400 text-center py-2">Seja o primeiro a comentar!</p>
              )}
            </div>
            
            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <input 
                type="text" 
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Adicione um comentário..."
                className="flex-1 text-sm border border-gray-300 rounded-full px-4 py-2 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              <button 
                type="submit" 
                disabled={!commentText.trim()}
                className="text-indigo-600 font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:text-indigo-800 px-2"
              >
                Publicar
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default PostCard;