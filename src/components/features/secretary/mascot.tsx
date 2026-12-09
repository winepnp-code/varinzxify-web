import styles from "./mascot.module.css";

/** ท่าทางของมะลิเปลี่ยนตามจังหวะสนทนาในกล่องแชต */
export default function SecretaryMascot({
    mood = "idle",
    compact = false,
}: {
    mood?: "idle" | "thinking" | "happy";
    compact?: boolean;
}) {
    return (
        <div aria-hidden="true" className={styles.scene} data-mood={mood} data-compact={compact || undefined}>
            <span className={styles.shadow} />
            <div className={styles.bounce}>
                <div className={styles.child}>
                    <span className={styles.arm} data-side="left" />
                    <span className={styles.arm} data-side="right" />
                    <span className={styles.overalls} />
                    <span className={styles.ear} data-side="left" />
                    <span className={styles.ear} data-side="right" />
                    <span className={styles.face}>
                        <span className={styles.fringe} />
                        <span className={styles.eye} data-side="left" />
                        <span className={styles.eye} data-side="right" />
                        <span className={styles.blush} data-side="left" />
                        <span className={styles.blush} data-side="right" />
                        <span className={styles.smile} />
                    </span>
                    <span className={styles.sprout} />
                </div>
            </div>
        </div>
    );
}
