// STUB: screens in the new navigation that have no backend yet. They say so
// plainly and never show invented results.
const STUBS = {
  stylist: {
    title: "Stylist",
    text: "Asking the stylist isn’t available yet. For now you can style an outfit around any piece in your rack.",
    action: { label: "Open the rack", to: "wardrobe" },
  },
  account: {
    title: "Account",
    text: "Accounts aren’t available yet. Everyone using this app shares one wardrobe. Saved outfits, plan settings and what you wore stay on this device.",
    action: { label: "Back to today", to: "home" },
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
