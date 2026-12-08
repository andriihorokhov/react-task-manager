function TaskSearch({
  search,
  setSearch,
}: {
  search: string;
  setSearch: (next: string) => void;
}) {
  return (
    <input
      className="field"
      type="search"
      value={search}
      placeholder="Search tasks"
      aria-label="Search tasks"
      onChange={(event) => setSearch(event.target.value)}
    />
  );
}

export default TaskSearch;
