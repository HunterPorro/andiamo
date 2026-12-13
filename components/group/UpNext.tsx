"use client";

import { pretty } from "@/lib/logic";
import { todosFor, type TodoTarget } from "@/lib/todo";
import type { Bundle, Member } from "@/lib/types";

/** The short list of what's waiting, for whoever is looking. Each row opens the place to do it. */
export function UpNext({ bundle, me, onOpen }: { bundle: Bundle; me: Member | null; onOpen: (target: TodoTarget) => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const todos = todosFor(bundle, me, today).slice(0, 5);
  const first = me?.name.split(" ")[0];

  return (
    <section className="card up-next" aria-labelledby="up-next-title">
      <h2 id="up-next-title">{first ? `Up next for ${first}` : "Up next for the group"}</h2>
      {todos.length === 0 ? (
        <p className="muted">Nothing is waiting on you. The next thing to land here will be a vote or a payment.</p>
      ) : (
        <ol className="todo-list">
          {todos.map((todo) => (
            <li key={todo.id} className={todo.overdue ? "late" : undefined}>
              <button type="button" onClick={() => onOpen(todo.target)}>
                <span className="todo-text">
                  <strong>{todo.title}</strong>
                  <small>{todo.detail}</small>
                </span>
                {todo.due && (
                  <span className="todo-due">
                    {todo.overdue ? "Was due " : "By "}
                    {pretty(todo.due)}
                  </span>
                )}
                {!todo.mine && <span className="todo-who">Anyone</span>}
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
