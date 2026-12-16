// The user's calendar day, not the server's: a task due today is overdue only after local midnight.
export const clientToday = () =>
  new Intl.DateTimeFormat('en-CA').format(new Date());
