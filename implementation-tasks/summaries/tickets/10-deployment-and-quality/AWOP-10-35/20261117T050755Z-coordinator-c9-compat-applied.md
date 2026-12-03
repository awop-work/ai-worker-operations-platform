# Map承認の送信型互換修正

- Worker: coordinator
- Outcome: applied and locally verified; acceptance pending
- Execution Repository: web
- Updated At: 2026-11-17T05:07:55Z

## 変更

- 利用者の承認に基づき、レビュー済み差分をWebのlogic、component、既存render testの3ファイルへ直接反映した。
- 公開送信型の差し戻し項目を従来どおり任意とし、検証後の内部型は選択肢別の必須項目を維持した。既定Adapterは不足項目を従来の順序・Errorで送信前に拒否する。正常時の結果型と送信bodyは現在の実装を維持した。

## 確認

- 反映前の差分適用可否確認と、反映後の対象ファイルのdiff checkは成功した。
- 反映後の3ファイルは検証済み候補とバイト単位で一致した。src、tests、public、.githubとpackage、TypeScript、Next.js、ESLintの設定も候補と一致した。3ファイルのSHA-256は順に `0c4c6446693104b9df7462c6a88081786c63a7d1dcffb16fd7378779d3760b5b`、`5c2c9799caa51f803a9aa73ecf994ca51445d28e7559242aafe5dbe517da1b9f`、`4c1697db560ac72a239fef15119533b20f0a391c43632c173d6d8877e5d1e90a`。
- 同一候補ではproduction／test型検査、対象Lint、関連logic／render 90件が成功した。実際の差分を独立レビューし、修正指摘はなかった。実ブラウザやHosted CIの成功はこの結果から主張しない。

## 留保

- C9の指摘修正確認と正式受入は別途必要。Node harnessは実ブラウザのfocusやhydrationを証明しない。
