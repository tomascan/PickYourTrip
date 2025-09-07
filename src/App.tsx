import { useState, useEffect } from 'react';
import { WelcomeScreen } from './components/WelcomeScreen';
import { CreateSession } from './components/CreateSession';
import { JoinSession } from './components/JoinSession';
import { PhotoUpload } from './components/PhotoUpload';
import { WaitingRoom } from './components/WaitingRoom';
import { VotingInterface } from './components/VotingInterface';
import { RescuePhase } from './components/RescuePhase';
import { Results } from './components/Results';
import { SessionData, Photo, User } from './types';

export type AppState = 'welcome' | 'create' | 'join' | 'upload' | 'waiting' | 'voting-round1' | 'rescue-phase' | 'results';

function App() {
  const [currentState, setCurrentState] = useState<AppState>('welcome');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [sessionData, setSessionData] = useState<SessionData | null>(null);

  // Load data from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('photoVoteUser');
    const savedSession = localStorage.getItem('photoVoteSession');
    
    if (savedUser && savedSession) {
      setCurrentUser(JSON.parse(savedUser));
      setSessionData(JSON.parse(savedSession));
      
      // Determine current state based on session phase
      const session = JSON.parse(savedSession);
      switch (session.phase) {
        case 'setup':
        case 'upload':
          setCurrentState('upload');
          break;
        case 'voting-round1':
          setCurrentState('voting-round1');
          break;
        case 'rescue-phase':
          setCurrentState('rescue-phase');
          break;
        case 'completed':
          setCurrentState('results');
          break;
        default:
          setCurrentState('waiting');
      }
    }
  }, []);

  // Save data to localStorage whenever it changes
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('photoVoteUser', JSON.stringify(currentUser));
    }
  }, [currentUser]);

  useEffect(() => {
    if (sessionData) {
      localStorage.setItem('photoVoteSession', JSON.stringify(sessionData));
    }
  }, [sessionData]);

  const addUserToSession = (user: User) => {
    setCurrentUser(user);
    setSessionData(prev => prev ? {
      ...prev,
      users: [...prev.users, user]
    } : null);
  };

  const addPhotosToSession = (photos: Photo[]) => {
    setSessionData(prev => {
      if (!prev || !currentUser) return prev;
      
      const updatedUsers = prev.users.map(u => 
        u.id === currentUser.id ? { ...u, hasUploadedPhotos: true } : u
      );

      return {
        ...prev,
        photos: [...prev.photos, ...photos],
        users: updatedUsers
      };
    });
  };

  const startVotingRound1 = () => {
    setSessionData(prev => prev ? { ...prev, phase: 'voting-round1' } : null);
    setCurrentState('voting-round1');
  };

  const updateVotesRound1 = (photoId: string, vote: 'like' | 'dislike') => {
    if (!sessionData || !currentUser) return;

    setSessionData(prev => {
      if (!prev) return null;

      const updatedPhotos = prev.photos.map(photo => {
        if (photo.id === photoId) {
          const newVotes = { ...photo.votes };
          newVotes[currentUser.id] = vote;
          const likeCount = Object.values(newVotes).filter(v => v === 'like').length;
          return { ...photo, votes: newVotes, likeCount };
        }
        return photo;
      });

      // Check if current user has voted on all photos
      const currentUserVotedAll = updatedPhotos.every(photo => 
        photo.votes[currentUser.id] !== undefined
      );

      // Update user's voting status
      const updatedUsers = prev.users.map(user => 
        user.id === currentUser.id 
          ? { ...user, hasVotedRound1: currentUserVotedAll }
          : user
      );

      // Check if all users have voted
      const allUsersVotedRound1 = updatedUsers.every(user => user.hasVotedRound1);

      let newPhase = prev.phase;
      let selectedPhotos = prev.selectedPhotos;
      let rejectedPhotos = prev.rejectedPhotos;

      if (allUsersVotedRound1) {
        // Calculate democratic threshold (more than half)
        const threshold = Math.ceil(updatedUsers.length / 2);
        
        selectedPhotos = updatedPhotos.filter(photo => photo.likeCount >= threshold);
        rejectedPhotos = updatedPhotos.filter(photo => photo.likeCount < threshold);
        
        newPhase = 'rescue-phase';
      }

      return {
        ...prev,
        photos: updatedPhotos,
        users: updatedUsers,
        phase: newPhase,
        selectedPhotos,
        rejectedPhotos
      };
    });
  };

  const updateUltraLike = (photoId: string) => {
    if (!sessionData || !currentUser) return;

    setSessionData(prev => {
      if (!prev) return null;

      const user = prev.users.find(u => u.id === currentUser.id);
      if (!user || user.ultraLikesRemaining <= 0) return prev;

      const updatedPhotos = prev.photos.map(photo => {
        if (photo.id === photoId) {
          const newUltraLikes = [...photo.ultraLikes, currentUser.id];
          return { ...photo, ultraLikes: newUltraLikes };
        }
        return photo;
      });

      const updatedUsers = prev.users.map(user => 
        user.id === currentUser.id 
          ? { ...user, ultraLikesRemaining: user.ultraLikesRemaining - 1 }
          : user
      );

      // Move photo from rejected to selected
      const photoToMove = prev.rejectedPhotos.find(p => p.id === photoId);
      let newSelectedPhotos = prev.selectedPhotos;
      let newRejectedPhotos = prev.rejectedPhotos;

      if (photoToMove) {
        newSelectedPhotos = [...prev.selectedPhotos, { ...photoToMove, ultraLikes: [...photoToMove.ultraLikes, currentUser.id] }];
        newRejectedPhotos = prev.rejectedPhotos.filter(p => p.id !== photoId);
      }

      // Check if all users have used all their ultraLikes or explicitly finished
      const allUsersFinishedRescue = updatedUsers.every(user => 
        user.ultraLikesRemaining === 0 || user.hasVotedRound2
      );

      return {
        ...prev,
        photos: updatedPhotos,
        users: updatedUsers,
        selectedPhotos: newSelectedPhotos,
        rejectedPhotos: newRejectedPhotos,
        phase: allUsersFinishedRescue ? 'completed' : prev.phase
      };
    });
  };

  const finishRescuePhase = () => {
    if (!sessionData || !currentUser) return;

    setSessionData(prev => {
      if (!prev) return null;

      const updatedUsers = prev.users.map(user => 
        user.id === currentUser.id 
          ? { ...user, hasVotedRound2: true }
          : user
      );

      const allUsersFinishedRescue = updatedUsers.every(user => 
        user.ultraLikesRemaining === 0 || user.hasVotedRound2
      );

      return {
        ...prev,
        users: updatedUsers,
        phase: allUsersFinishedRescue ? 'completed' : prev.phase
      };
    });
  };

  const resetApp = () => {
    localStorage.removeItem('photoVoteUser');
    localStorage.removeItem('photoVoteSession');
    setCurrentUser(null);
    setSessionData(null);
    setCurrentState('welcome');
  };

  // Auto-transition to results when phase is completed
  useEffect(() => {
    if (sessionData?.phase === 'completed' && currentState !== 'results') {
      setCurrentState('results');
    }
  }, [sessionData?.phase, currentState]);

  // Auto-transition to rescue phase
  useEffect(() => {
    if (sessionData?.phase === 'rescue-phase' && currentState === 'voting-round1') {
      setCurrentState('rescue-phase');
    }
  }, [sessionData?.phase, currentState]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500">
      {currentState === 'welcome' && (
        <WelcomeScreen 
          onCreateSession={() => setCurrentState('create')}
          onJoinSession={() => setCurrentState('join')}
        />
      )}
      
      {currentState === 'create' && (
        <CreateSession 
          onSessionCreated={(session) => {
            setSessionData(session);
            setCurrentState('upload');
          }}
          onUserCreated={setCurrentUser}
        />
      )}
      
      {currentState === 'join' && (
        <JoinSession 
          onSessionJoined={(session, user) => {
            setSessionData(session);
            setCurrentUser(user);
            setCurrentState('upload');
          }}
        />
      )}
      
      {currentState === 'upload' && sessionData && currentUser && (
        <PhotoUpload 
          sessionData={sessionData}
          currentUser={currentUser}
          onPhotosUploaded={addPhotosToSession}
          onContinue={() => setCurrentState('waiting')}
        />
      )}

      {currentState === 'waiting' && sessionData && currentUser && (
        <WaitingRoom 
          sessionData={sessionData}
          currentUser={currentUser}
          onStartVoting={startVotingRound1}
        />
      )}
      
      {currentState === 'voting-round1' && sessionData && currentUser && (
        <VotingInterface 
                  sessionData={sessionData}
                  currentUser={currentUser}
                  onVote={updateVotesRound1} onVotingComplete={function (): void {
                      throw new Error('Function not implemented.');
                  } }        />
      )}

      {currentState === 'rescue-phase' && sessionData && currentUser && (
        <RescuePhase 
          sessionData={sessionData}
          currentUser={currentUser}
          onUltraLike={updateUltraLike}
          onFinishRescue={finishRescuePhase}
        />
      )}
      
      {currentState === 'results' && sessionData && (
        <Results 
          sessionData={sessionData}
          onStartOver={resetApp}
        />
      )}
    </div>
  );
}

export default App;