import { Phone } from "lucide-react";

export function ContactCall() {
  return (
    <div className="contact-call">
      <Phone aria-hidden="true" />
      <div><strong>Позвонить</strong><p>Номер появится после согласования</p></div>
      <span className="demo-tag">Демо</span>
    </div>
  );
}
