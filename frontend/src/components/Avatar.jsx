export default function Avatar({ name = '?', size = 40, url = '' }) {
    const letter = (name || '?')[0].toUpperCase();
    const colors = ['#1d9bf0', '#7856ff', '#f91880', '#00ba7c', '#ff7a00'];
    const color = colors[letter.charCodeAt(0) % colors.length];

    if (url) {
        return <img src={url} alt={name} className="avatar" style={{ width: size, height: size }} />;
    }
    return (
        <div className="avatar-placeholder" style={{ width: size, height: size, fontSize: size * 0.4, background: color }}>
            {letter}
        </div>
    );
}
