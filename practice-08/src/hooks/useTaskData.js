import { useState, useEffect, useCallback } from 'react';

export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const isLoading = status === 'loading';
  console.log(isLoading, snapshot.tasks.length);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setError(null);

    api
      .loadInitialData(filters, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setSnapshot(data);
          setStatus('ready');
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err);
          setStatus('error');
        }
      });

    return () => controller.abort();
  }, [api, filters, reloadTick]);

  const refresh = useCallback(() => {
    setReloadTick((tick) => tick + 1);
  }, []);

  async function runMutation(action) {
    setPending(true);
    setMutationError(null);
    try {
      await action();
      refresh();
      return true;
    } catch (err) {
      setMutationError(err);
      return false;
    } finally {
      setPending(false);
    }
  }

  return {
    snapshot,
    status,
    isLoading,
    error,
    mutationError,
    pending,
    refresh,
    saveTask: (id, value) =>
      runMutation(() => (id ? api.updateTask(id, value) : api.createTask(value))),
    toggleTask: (task) => runMutation(() => api.setTaskCompleted(task.id, !task.completed)),
    deleteTask: (id) => runMutation(() => api.deleteTask(id)),
    resetData: () => runMutation(() => api.resetDemoData()),
  };
}
