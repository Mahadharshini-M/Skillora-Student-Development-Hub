export function getInitials(name) {
  return (
    String(name || 'Student')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || '')
      .join('')
      .toUpperCase() || 'ST'
  );
}

export default function Avatar({ user, className = '', style = {} }) {
  const initials = user?.avatar_initials || getInitials(user?.name);
  const src = user?.profile_picture || '';

  return (
    <div className={className} style={style}>
      {src ? (
        <img
          src={src}
          alt={user?.name || 'Student'}
          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit', display: 'block' }}
        />
      ) : (
        initials
      )}
    </div>
  );
}
