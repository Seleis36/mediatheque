import { BookGrid } from "./components/BookGrid";
import { Panel } from "./components/Panel";
import { SAMPLE_BOOKS } from "./data/sample";

export default function App() {
  return (
    <div className="mx-auto max-w-6xl p-6">
      <Panel title="Catalogue">
        <BookGrid books={SAMPLE_BOOKS} />
      </Panel>
    </div>
  );
}
