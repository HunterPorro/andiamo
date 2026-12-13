import { avatarColor } from "@/lib/palette";

function Face({ name }: { name: string }) {
  return (
    <span className="et-face" style={{ background: avatarColor(name) }}>
      {name[0]}
    </span>
  );
}

/** What else lives in a trip, shown as the thing itself rather than described. */
export function EveryTrip() {
  return (
    <ul className="et">
      <li>
        <div className="et-art et-poll" aria-hidden="true">
          <p>Santorini or Milos?</p>
          <div>
            <span>Milos</span>
            <i style={{ width: "60%" }} />
            <b>3</b>
          </div>
          <div>
            <span>Santorini</span>
            <i style={{ width: "40%" }} />
            <b>2</b>
          </div>
        </div>
        <h3>Polls</h3>
        <p>Vote on the things that need a decision.</p>
      </li>
      <li>
        <div className="et-art et-arrive" aria-hidden="true">
          <div>
            <Face name="Maya" />
            <span>FCO 9:40</span>
          </div>
          <div>
            <Face name="Jordan" />
            <span>FCO 10:15</span>
          </div>
          <div>
            <Face name="Priya" />
            <span>FCO 13:05</span>
          </div>
        </div>
        <h3>Arrivals</h3>
        <p>Who lands when, and who waits.</p>
      </li>
      <li>
        <div className="et-art et-book" aria-hidden="true">
          <div className="et-ticket">
            <strong>Flat in Monti</strong>
            <span>Jun 7 to 10, 3 nights</span>
            <em>Booked</em>
          </div>
          <div className="et-ticket open">
            <strong>Naxos</strong>
            <span>Jun 13 to 15</span>
            <em>No bed yet</em>
          </div>
        </div>
        <h3>Bookings</h3>
        <p>Every reference in one place.</p>
      </li>
      <li>
        <div className="et-art et-split" aria-hidden="true">
          <Face name="Priya" />
          <span className="et-arrow">
            <b>$42</b>
          </span>
          <Face name="Sam" />
        </div>
        <h3>Shared costs</h3>
        <p>Euros or dollars, settled in a few payments.</p>
      </li>
      <li>
        <div className="et-art et-pack" aria-hidden="true">
          <span className="done">Passports</span>
          <span className="done">ETIAS</span>
          <span>Adapter, Alex</span>
        </div>
        <h3>Packing</h3>
        <p>And who brings the shared stuff.</p>
      </li>
      <li>
        <div className="et-art et-days" aria-hidden="true">
          {[
            ["Rome", "Forum", "Trastevere"],
            ["Rome", "Vatican"],
            ["Train", "Florence", "Duomo"],
          ].map((day, i) => (
            <div key={i}>
              <small>Day {i + 1}</small>
              {day.map((item) => (
                <span key={item} className={item === "Train" ? "move" : undefined}>
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
        <h3>The day plan</h3>
        <p>Drag plans between days.</p>
      </li>
    </ul>
  );
}
