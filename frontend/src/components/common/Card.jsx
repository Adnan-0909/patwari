import React from "react";

export function Card({ title, description, badge, children, className = "" }) {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || description || badge) && (
        <div className="card-header">
          <div>
            {title && <h2 className="card-title">{title}</h2>}
            {description && <p className="card-description">{description}</p>}
          </div>
          {badge}
        </div>
      )}
      <div className="card-body">{children}</div>
    </section>
  );
}
