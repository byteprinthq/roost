/** The colour of a server's state. Off is no danger, only quiet. */
export const dot = (state: string | null) => (state === 'running' ? 'bg-success' : state === 'offline' ? 'bg-muted-foreground' : state === null || state === 'checking' || state === 'starting' || state === 'stopping' ? 'bg-warning' : 'bg-destructive');
