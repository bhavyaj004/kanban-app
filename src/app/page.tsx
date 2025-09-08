'use client';

import { useState, useEffect } from 'react';

interface Board {
  id: number;
  name: string;
  tasks: Task[];
  columns: Column[];
}

interface Column {
  id: number;
  name: string;
  order: number;
}

interface Task {
  id: number;
  title: string;
  description?: string;
  columnId?: number;
  order: number;
}

export default function Home() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [selectedBoard, setSelectedBoard] = useState<Board | null>(null);
  const [columns, setColumns] = useState<Column[]>([]);
  const [newBoardName, setNewBoardName] = useState('');
  const [newTask, setNewTask] = useState({ title: '', description: '', columnId: 0, boardId: 0 });
  const [errors, setErrors] = useState({ board: '', task: '' });
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignup, setIsSignup] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' || 'dark';
    setTheme(savedTheme);
    document.body.className = savedTheme;
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
    }
  }, []);

  useEffect(() => {
    if (token) fetchBoards();
  }, [token]);

  useEffect(() => {
    if (selectedBoard) {
      setColumns(selectedBoard.columns || []);
    }
  }, [selectedBoard]);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.body.className = newTheme;
  };

  const handleAuth = async () => {
    const mode = isSignup ? 'signup' : 'login';
    const res = await fetch(`/api/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, mode }),
    });
    if (res.ok) {
      const { token } = await res.json();
      localStorage.setItem('token', token);
      setToken(token);
    } else {
      alert('Auth failed');
    }
  };

  const fetchBoards = async () => {
    const res = await fetch('/api/boards', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setBoards(data);
      if (data.length > 0 && !selectedBoard) setSelectedBoard(data[0]);
    }
  };

  const createBoard = async () => {
    if (!newBoardName.trim()) {
      setErrors({ ...errors, board: 'Name required' });
      return;
    }
    setErrors({ ...errors, board: '' });
    const res = await fetch('/api/boards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: newBoardName }),
    });
    if (res.ok) {
      setNewBoardName('');
      fetchBoards(); 
    }
  };

  const updateBoard = async (id: number, name: string) => {
    if (!name.trim()) return;
    await fetch('/api/boards', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id, name }),
    });
    fetchBoards();
  };

  const deleteBoard = async (id: number) => {
    await fetch('/api/boards', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id }),
    });
    fetchBoards();
    if (selectedBoard?.id === id) setSelectedBoard(null);
  };

  const createTask = async () => {
    if (!newTask.title.trim() || !selectedBoard || !newTask.columnId) {
      setErrors({ ...errors, task: 'Title, board, and column required' });
      return;
    }
    setErrors({ ...errors, task: '' });
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...newTask, boardId: selectedBoard.id }),
    });
    if (res.ok) {
      const newTaskData = await res.json(); 
      setNewTask({ title: '', description: '', columnId: 0, boardId: 0 });
     
      if (selectedBoard) {
        setSelectedBoard({
          ...selectedBoard,
          tasks: [...selectedBoard.tasks, newTaskData],
        });
      }
    }
  };

  const updateTask = async (id: number, data: Partial<Task>) => {
    await fetch('/api/tasks', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id, ...data }),
    });
    if (selectedBoard) {
      setSelectedBoard({
        ...selectedBoard,
        tasks: selectedBoard.tasks.map(t => (t.id === id ? { ...t, ...data } : t)),
      });
    }
  };

  const deleteTask = async (id: number) => {
    await fetch('/api/tasks', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id }),
    });
    if (selectedBoard) {
      setSelectedBoard({
        ...selectedBoard,
        tasks: selectedBoard.tasks.filter(t => t.id !== id),
      });
    }
  };

  const createColumn = async () => {
    if (!selectedBoard) return;
    const name = prompt('New Column Name');
    if (!name?.trim()) return;
    await fetch('/api/columns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name, boardId: selectedBoard.id }),
    });
    fetchBoards(); 
  };

 
  const handleDragStart = (e: React.DragEvent, taskId: number) => {
    e.dataTransfer.setData('taskId', taskId.toString());
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetColumnId: number) => {
    e.preventDefault();
    const taskId = parseInt(e.dataTransfer.getData('taskId'));
    if (!selectedBoard) return;
    const task = selectedBoard.tasks.find(t => t.id === taskId);
    if (!task) return;

    const targetTasks = selectedBoard.tasks.filter(t => t.columnId === targetColumnId);
    const newOrder = targetTasks.length > 0 ? Math.max(...targetTasks.map(t => t.order)) + 1 : 1;

    await updateTask(taskId, { columnId: targetColumnId, order: newOrder });
    
    if (selectedBoard) {
      setSelectedBoard({
        ...selectedBoard,
        tasks: selectedBoard.tasks.map(t =>
          t.id === taskId ? { ...t, columnId: targetColumnId, order: newOrder } : t
        ),
      });
    }
  };

  if (!token) {
    return (
      <div style={{ padding: '2rem' }}>
        <h1>{isSignup ? 'Signup' : 'Login'}</h1>
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" />
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" />
        <button onClick={handleAuth}>{isSignup ? 'Signup' : 'Login'}</button>
        <button onClick={() => setIsSignup(!isSignup)}>Switch to {isSignup ? 'Login' : 'Signup'}</button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <div className="sidebar">
        <h2>All Boards ({boards.length})</h2>
        {boards.map(board => (
          <div key={board.id} className="board-title" onClick={() => setSelectedBoard(board)}>
            {board.name} <button onClick={() => deleteBoard(board.id)}>Delete</button>
          </div>
        ))}
        <input value={newBoardName} onChange={e => setNewBoardName(e.target.value)} placeholder="New Board Name" />
        {errors.board && <div className="error">{errors.board}</div>}
        <button onClick={createBoard}>Create New Board</button>
        <button onClick={toggleTheme}>Toggle {theme === 'dark' ? 'Light' : 'Dark'} Mode</button>
      </div>
      {selectedBoard && (
        <div style={{ flex: 1, padding: '1rem' }}>
          <h1>{selectedBoard.name}</h1>
          <button onClick={createColumn}>+ New Column</button>
          <div style={{ display: 'flex' }} className="main">
            {columns.sort((a, b) => a.order - b.order).map(col => {
              const tasks = selectedBoard.tasks.filter(t => t.columnId === col.id).sort((a, b) => a.order - b.order);
              return (
                <div
                  key={col.id}
                  className="column"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, col.id)}
                >
                  <div className="column-header">
                    <div className={`${col.name.toLowerCase()}-indicator column-indicator`}></div>
                    {col.name} ({tasks.length})
                  </div>
                  {tasks.map(task => (
                    <div
                      key={task.id}
                      className="task-card"
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                    >
                      <h3>{task.title}</h3>
                      <p>{task.description}</p>
                      <select
                        value={task.columnId || 0}
                        onChange={(e) => updateTask(task.id, { columnId: parseInt(e.target.value) })}
                      >
                        <option value={0}>Select Column</option>
                        {columns.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <button onClick={() => deleteTask(task.id)}>Delete</button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          <h2>Add New Task</h2>
          <input value={newTask.title} onChange={e => setNewTask({ ...newTask, title: e.target.value })} placeholder="Title" />
          <textarea value={newTask.description} onChange={e => setNewTask({ ...newTask, description: e.target.value })} placeholder="Description" />
          <select value={newTask.columnId} onChange={e => setNewTask({ ...newTask, columnId: parseInt(e.target.value) })}>
            <option value={0}>Select Column</option>
            {columns.map(col => <option key={col.id} value={col.id}>{col.name}</option>)}
          </select>
          {errors.task && <div className="error">{errors.task}</div>}
          <button onClick={createTask}>Add Task</button>
        </div>
      )}
    </div>
  );
}