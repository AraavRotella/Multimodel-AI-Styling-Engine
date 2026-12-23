// STUB: a screen in the navigation that has no backend yet. It says so plainly
// and never shows invented results.
const STUBS = {
  stylist: {
    title: "Stylist",
    text: "Asking the stylist isn’t available yet. For now you can style an outfit around any piece in your rack.",
    action: { label: "Open the rack", to: "wardrobe" },
  },
};

export default function StubScreen({ name, onGo }) {
  const { title, text, action } = STUBS[name];
  return (
    <div className="home-stub">
      <h1 className="home-stub-title">{title}</h1>
      <p>{text}</p>
      <button type="button" className="home-btn primary" onClick={() => onGo(action.to)}>
        {action.label}
      </button>
    </div>
  );
}
