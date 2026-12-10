function TaskSearch({
  search,
  setSearch,
}: {
  search: string;
  setSearch: (next: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm text-muted">
      Search
      <input
        className="field"
        type="search"
        value={search}
        placeholder="Search tasks"
        onChange={(event) => setSearch(event.target.value)}
      />
    </label>
  );
}

export default TaskSearch;
