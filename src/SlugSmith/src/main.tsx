import {
  lazy,
  Suspense,
  useState,
  useRef,
  useEffect,
  type ComponentType,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Link2,
  PenLine,
  Eye,
  Info,
  X,
  Undo2,
  Redo2,
  TriangleAlert,
  ChevronRight,
} from "lucide-react";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "./style.css";
import {
  ids,
  templates,
  parseHash,
  serialize,
  type Data,
  type Id,
  type Props,
} from "./model";
import { Cover } from "./covers";

const editors = {
  glass: lazy(() => import("./Glass")),
  brand: lazy(() => import("./Brand")),
  metro: lazy(() => import("./Metro")),
  bonsai: lazy(() => import("./Bonsai")),
};
const base = location.href.split("#")[0].split("?")[0];
const description = {
  glass: "Pattern and paint a rose window.",
  brand: "Design a logo, palette and typography.",
  metro: "Draw a transit network and trace routes.",
  bonsai: "Grow and shape a living 3D tree.",
};
function Logo() {
  return (
    <button className="logo" onClick={() => location.assign(base)}>
      <img width={32} src={import.meta.env.BASE_URL + "smith.svg"} />
      SlugSmith
    </button>
  );
}
function Help() {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className="help" onClick={() => ref.current?.showModal()}>
        <Info />
        How sharing works
      </button>
      <dialog ref={ref}>
        <button
          style={{ float: "right" }}
          aria-label="Close"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
        <h2>Sharing a snapshot</h2>
        <p>
          Every edit updates the link after a short pause. Use Copy link to
          capture the latest changes. Refreshing loads the version in the
          address bar.
        </p>
        <p>
          Anyone with the URL can read the entire creation. Keep private
          information out of it. Links over 2,000 characters may get cut off in
          chat.
        </p>
        <p>
          Visitors can explore, edit and share their own version. Your original
          link stays the same.
        </p>
      </dialog>
    </>
  );
}
function Home({ start }: { start: (id: Id) => void }) {
  return (
    <div className="home">
      <header>
        <Logo />
        <span className="fill" />
        <Help />
      </header>
      <main>
        <div className="eyebrow">
          <span className="dash" />
          New creation
        </div>
        <h1>Choose a template</h1>
        <section className="gallery">
          {ids.map((id, i) => (
            <button className={"tile " + id} key={id} onClick={() => start(id)}>
              <div className="cover">
                <Cover id={id} />
              </div>
              <div className="caption">
                <div className="row">
                  <strong>{templates[id].title}</strong>
                  <ArrowUpRight />
                </div>
                <p>{description[id]}</p>
              </div>
            </button>
          ))}
        </section>
      </main>
    </div>
  );
}
type Session = { id: Id; initial: Data; shared: boolean };
function Studio({ session, worker }: { session: Session; worker: Worker }) {
  const { id, initial, shared } = session;
  const Editor = editors[id] as ComponentType<Props<Data>>;
  const [data, set] = useState(initial),
    [edit, setEdit] = useState(!shared),
    [error, fail] = useState(""),
    [length, measure] = useState(shared ? location.href.length : 0),
    [copied, mark] = useState(false),
    [busy, wait] = useState(!shared);
  const past = useRef<Data[]>([]),
    future = useRef<Data[]>([]),
    seq = useRef(0),
    timer = useRef(0),
    pending = useRef<((url: string) => void)[]>([]);
  function queue(d: Data, json = serialize(d)) {
    const token = ++seq.current;
    clearTimeout(timer.current);
    wait(true);
    mark(false);
    fail("");
    worker.onmessage = ({ data: r }) => {
      if (r.seq !== seq.current) return;
      timer.current = 0;
      try {
        if (r.error) throw Error(r.error);
        const url = base + "#/" + id + "/1/" + r.payload;
        history.replaceState(null, "", url);
        if (location.href !== url) throw Error();
        measure(url.length);
        wait(false);
        pending.current.splice(0).forEach((f) => f(url));
      } catch {
        pending.current.splice(0).forEach((f) => f(""));
        fail("Link update failed. Your latest changes are only visible here.");
        wait(false);
        measure(0);
      }
    };
    timer.current = window.setTimeout(
      () => worker.postMessage({ id, seq: token, json }),
      240,
    );
  }
  useEffect(() => {
    if (!shared) queue(initial);
    return () => {
      clearTimeout(timer.current);
      seq.current++;
      pending.current.splice(0).forEach((f) => f(""));
    };
  }, []);
  function update(next: Data) {
    try {
      const json = serialize(next);
      if (!templates[id].schema.safeParse(next).success)
        throw Error("This change exceeds the template limits.");
      past.current.push(data);
      if (past.current.length > 50) past.current.shift();
      future.current = [];
      set(next);
      queue(next, json);
      return true;
    } catch (e) {
      fail((e as Error).message + " Edit rejected.");
      return false;
    }
  }
  function undo(reverse = false) {
    const next = (reverse ? future : past).current.pop();
    if (next) {
      (reverse ? past : future).current.push(data);
      set(next);
      queue(next);
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        edit &&
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "z" &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault();
        undo(e.shiftKey);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  async function copy() {
    // The timer ID stays set until the latest worker reply, even before React renders busy.
    const result =
      timer.current !== 0
        ? new Promise<string>((resolve) => pending.current.push(resolve))
        : Promise.resolve(location.href);
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/plain": result.then((url) => {
              if (!url) throw Error();
              return new Blob([url], { type: "text/plain" });
            }),
          }),
        ]);
      } else {
        const url = await result;
        if (!url) throw Error();
        await navigator.clipboard.writeText(url);
      }
      mark(true);
      setTimeout(() => mark(false), 1800);
    } catch {
      fail(
        "Copy unavailable. Wait for the link to update and copy it from the address bar.",
      );
    }
  }
  return (
    <div className="studio">
      <header>
        <button
          title="All templates"
          aria-label="All templates"
          onClick={() => location.assign(base)}
        >
          <ArrowLeft />
        </button>
        <img width="25" src={import.meta.env.BASE_URL + "smith.svg"} />
        <ChevronRight className="muted" />
        <b>{templates[id].title}</b>
        <span className="fill" />
        {edit && (
          <>
            <button
              aria-label="Undo"
              disabled={!past.current.length}
              onClick={() => undo()}
            >
              <Undo2 />
            </button>
            <button
              aria-label="Redo"
              disabled={!future.current.length}
              onClick={() => undo(true)}
            >
              <Redo2 />
            </button>
          </>
        )}
        <small className={length > 2000 ? "warning" : ""} role="status">
          {busy
            ? "Updating link…"
            : length > 2000
              ? "⚠ " + length + " / 2,000 · May be truncated"
              : length
                ? length + " / 2,000"
                : "Link unavailable"}
        </small>
        <button className="secondary" onClick={() => setEdit(!edit)}>
          {edit ? (
            <>
              <Eye />
              Preview
            </>
          ) : (
            <>
              <PenLine />
              Edit
            </>
          )}
        </button>
        <button className="primary" disabled={!busy && !length} onClick={copy}>
          {copied ? (
            <>
              <Check />
              Copied
            </>
          ) : (
            <>
              <Link2 />
              Copy link
            </>
          )}
        </button>
      </header>
      {error && (
        <button className="toast" role="alert" onClick={() => fail("")}>
          <TriangleAlert />
          {error}
          <X />
        </button>
      )}
      <div className="work">
        <Suspense fallback={<div className="center">Loading studio…</div>}>
          <Editor data={data} update={update} edit={edit} />
        </Suspense>
      </div>
      <footer>
        <Help />
      </footer>
    </div>
  );
}
function App() {
  const [session, open] = useState<Session>(),
    [message, notify] = useState(location.hash ? "Opening snapshot…" : ""),
    [key, reset] = useState(0);
  const worker = useRef<Worker | null>(null);
  function navigate(id?: Id) {
    worker.current?.terminate();
    open(undefined);
    reset((n) => n + 1);
    notify("");
    if (!id && !location.hash) return;
    const w = (worker.current = new Worker(
      new URL("./codec.worker.ts", import.meta.url),
      { type: "module" },
    ));
    w.onerror = () => {
      open(undefined);
      notify("The snapshot worker could not load. Reload to try again.");
    };
    if (id) {
      history.pushState(null, "", base);
      open({ id, initial: templates[id].initial, shared: false });
      return;
    }
    try {
      const route = parseHash(location.hash);
      notify("Opening snapshot…");
      w.onmessage = ({ data: r }) => {
        if (r.error) notify(r.error);
        else {
          notify("");
          open({ id: route.id, initial: r.value, shared: true });
        }
      };
      w.postMessage({ ...route, seq: 0 });
    } catch (e) {
      notify((e as Error).message);
    }
  }
  useEffect(() => {
    const read = () => navigate();
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  if (message)
    return (
      <div className="center">
        <Logo />
        <p>{message}</p>
        <a href={base}>All templates</a>
      </div>
    );
  return session ? (
    <Studio key={key} session={session} worker={worker.current!} />
  ) : (
    <Home start={navigate} />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
