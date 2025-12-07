import { Post, User, Comment, Notification } from "../types";

const POSTS_KEY = 'vision_ai_posts';
const USERS_KEY = 'vision_ai_users';
const SESSION_KEY = 'vision_ai_session';
const NOTIFICATIONS_KEY = 'vision_ai_notifications';

// --- Auth Services ---

const getUsers = (): User[] => {
  try {
    const stored = localStorage.getItem(USERS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    return [];
  }
};

export const getUserById = (userId: string): User | undefined => {
  const users = getUsers();
  return users.find(u => u.id === userId);
};

export const updateUserAvatar = (userId: string, avatarBase64: string): User | null => {
  const users = getUsers();
  const userIndex = users.findIndex(u => u.id === userId);
  
  if (userIndex === -1) return null;

  // Atualiza usuário
  users[userIndex].avatarUrl = avatarBase64;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));

  // Atualiza sessão se for o usuário logado
  const session = getCurrentSession();
  if (session && session.id === userId) {
    const newSession = { ...session, avatarUrl: avatarBase64 };
    localStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
  }

  // ATUALIZAÇÃO EM CASCATA (Simulando banco relacional)
  // Atualiza posts e comentários antigos para mostrar a nova foto
  const posts = getPosts();
  const updatedPosts = posts.map(post => {
    let changed = false;
    let newPost = { ...post };

    // Se o dono do post é o usuário atualizado
    if (newPost.userId === userId) {
      newPost.userAvatar = avatarBase64;
      changed = true;
    }

    // Atualiza comentários feitos por esse usuário
    const updatedComments = newPost.comments.map(c => {
      if (c.userId === userId) {
        return { ...c, userAvatar: avatarBase64 };
      }
      return c;
    });
    
    // Verifica se houve mudança nos comentários
    if (JSON.stringify(newPost.comments) !== JSON.stringify(updatedComments)) {
      newPost.comments = updatedComments;
      changed = true;
    }

    return changed ? newPost : post;
  });

  localStorage.setItem(POSTS_KEY, JSON.stringify(updatedPosts));

  return users[userIndex];
};

export const registerUser = (name: string, email: string, password: string): { success: boolean, message?: string, user?: User } => {
  const users = getUsers();
  
  if (users.find(u => u.email === email)) {
    return { success: false, message: "Este email já está cadastrado." };
  }

  if (users.find(u => u.name === name)) {
    return { success: false, message: "Este nome de usuário já está em uso." };
  }

  const newUser: User = {
    id: Date.now().toString(),
    name,
    email,
    password 
  };

  users.push(newUser);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  localStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
  
  return { success: true, user: newUser };
};

export const loginUser = (identifier: string, password: string): { success: boolean, message?: string, user?: User } => {
  const users = getUsers();
  const user = users.find(u => (u.email === identifier || u.name === identifier) && u.password === password);

  if (!user) {
    return { success: false, message: "Usuário/Email ou senha incorretos." };
  }

  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return { success: true, user };
};

export const logoutUser = () => {
  localStorage.removeItem(SESSION_KEY);
};

export const getCurrentSession = (): User | null => {
  try {
    const stored = localStorage.getItem(SESSION_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (e) {
    return null;
  }
};

// --- Notification Services ---

const getNotifications = (): Notification[] => {
  try {
    const stored = localStorage.getItem(NOTIFICATIONS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    return [];
  }
};

const createNotification = (notification: Notification) => {
  const notifications = getNotifications();
  notifications.unshift(notification); 
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
};

export const getUserNotifications = (userId: string): Notification[] => {
  return getNotifications().filter(n => n.recipientUserId === userId);
};

export const markNotificationsAsRead = (userId: string) => {
  const notifications = getNotifications();
  const updated = notifications.map(n => 
    n.recipientUserId === userId ? { ...n, isRead: true } : n
  );
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
};

// --- Post Services ---

const getInitialPosts = (): Post[] => {
  return [];
};

export const getPosts = (): Post[] => {
  try {
    const stored = localStorage.getItem(POSTS_KEY);
    const posts = stored ? JSON.parse(stored) : getInitialPosts();
    return posts.map((p: any) => ({
      ...p,
      comments: p.comments || []
    }));
  } catch (e) {
    console.error("Erro ao ler storage", e);
    return [];
  }
};

export const createPost = (
  user: User, 
  postData: Omit<Post, 'id' | 'timestamp' | 'likes' | 'dislikes' | 'userReaction' | 'userId' | 'userName' | 'comments' | 'userAvatar'>
): Post => {
  const posts = getPosts();
  
  const newPost: Post = {
    id: Date.now().toString(),
    userId: user.id,
    userName: user.name,
    userAvatar: user.avatarUrl, // Salva o avatar atual no post
    timestamp: Date.now(),
    likes: 0,
    dislikes: 0,
    userReaction: null,
    comments: [],
    ...postData
  };

  const updatedPosts = [newPost, ...posts];
  
  try {
    localStorage.setItem(POSTS_KEY, JSON.stringify(updatedPosts));
  } catch (e) {
    alert("Armazenamento cheio! Tente remover imagens antigas.");
  }
  
  return newPost;
};

export const addComment = (postId: string, user: User, text: string): Post[] => {
  const posts = getPosts();
  let postOwnerId = "";

  const updatedPosts = posts.map(post => {
    if (post.id === postId) {
      postOwnerId = post.userId;
      const newComment: Comment = {
        id: Date.now().toString(),
        userId: user.id,
        userName: user.name,
        userAvatar: user.avatarUrl,
        text,
        timestamp: Date.now()
      };
      return { ...post, comments: [...post.comments, newComment] };
    }
    return post;
  });

  localStorage.setItem(POSTS_KEY, JSON.stringify(updatedPosts));

  if (postOwnerId && postOwnerId !== user.id) {
    createNotification({
      id: Date.now().toString(),
      recipientUserId: postOwnerId,
      actorId: user.id,
      actorName: user.name,
      actorAvatar: user.avatarUrl,
      type: 'COMMENT',
      postId,
      previewText: text,
      timestamp: Date.now(),
      isRead: false
    });
  }

  return updatedPosts;
};

export const toggleReaction = (postId: string, type: 'like' | 'dislike'): Post[] => {
  const posts = getPosts();
  const currentUser = getCurrentSession(); 

  const updatedPosts = posts.map(post => {
    if (post.id !== postId) return post;

    const newPost = { ...post };
    let isAddingLike = false;

    if (newPost.userReaction === type) {
      newPost.userReaction = null;
      if (type === 'like') newPost.likes--;
      if (type === 'dislike') newPost.dislikes--;
    } else if (newPost.userReaction === null) {
      newPost.userReaction = type;
      if (type === 'like') {
        newPost.likes++;
        isAddingLike = true;
      }
      if (type === 'dislike') newPost.dislikes++;
    } else {
      if (type === 'like') {
        newPost.likes++;
        newPost.dislikes--;
        isAddingLike = true;
      } else {
        newPost.dislikes++;
        newPost.likes--;
      }
      newPost.userReaction = type;
    }

    if (isAddingLike && currentUser && post.userId !== currentUser.id) {
       createNotification({
        id: Date.now().toString(),
        recipientUserId: post.userId,
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorAvatar: currentUser.avatarUrl,
        type: 'LIKE',
        postId,
        timestamp: Date.now(),
        isRead: false
      });
    }
    
    return newPost;
  });

  localStorage.setItem(POSTS_KEY, JSON.stringify(updatedPosts));
  return updatedPosts;
};

export const deletePost = (postId: string): Post[] => {
  const posts = getPosts().filter(p => p.id !== postId);
  localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
  return posts;
};