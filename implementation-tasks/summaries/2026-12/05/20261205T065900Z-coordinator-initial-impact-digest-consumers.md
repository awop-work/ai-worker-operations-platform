# 初期影響提案のダイジェストと通常の草案

- Worker: coordinator
- Attempt: 手動確認
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-05T06:59:00Z

## 実行結果

旧Protocolの公開ヘルパーは、不対サロゲートを含む文字列にもダイジェストを返す。現行RustではJSON入力時に拒否する。旧版と現行の静的解析器では、通常の草案生成でこの差が現れる入力を確認できなかった。移植漏れの集計には加えない。[Specialistの報告](20261205T064859Z-review-g2-initial-impact-digest-consumer-boundary-slot-1-attempt-01.md)

## 変更Path

なし。

## 検証

- Runnerの旧版 `84ab9b8` と現行の `static-code-graph.ts` は同じ内容（`b52886df`）。通常の関数、エスケープした識別子、文字列と計算式のメソッド名、モジュール名、文字列データの6入力で出力が一致した。対象の識別子は解析に失敗し、ほかの入力で生成されたグラフには不対サロゲートがなかった。
- 旧Control PlaneのMigration 12では草案と草案履歴がJSONBを使用する。[既存の隔離PostgreSQL試験](../../tickets/09-interface-and-artifacts/AWOP-09-21-C14/20261205T014858Z-coordinator-planned-impact-wire-verification.md)は不対サロゲートを含むキーと値を拒否した。旧Prismaが受信した不正本文をそのままDBに渡すかは実行していない。

## Findings

Jevの確認先は参考情報。Coordinatorの次の確認は実行結果と利用箇所に基づく。

| 指摘 | Jev | 根拠と次の確認 |
|---|---|---|
| 1. 公開ヘルパーの入力差 | UNRESOLVED 0.25、検証 0.29 | Protocolの実動作差を確認済み。通常草案への到達性を確認する。 |
| 2. 旧Runnerの生成 | NO_FIX 0.32、要件 0.23 | 旧 `static-code-graph.ts` の6入力で伝播なし。通常生成の修正は見送る。 |
| 3. Rust側の草案入力 | UNRESOLVED 0.79 | 同じ解析器とUTF-8デコードで合成入力を確認。別の生成経路があれば照合する。 |
| 4. AI提案の除外 | UNRESOLVED 0.41、実装 0.38 | 両版はrootの提案をハッシュ対象から除外する。入れ子の扱いは別条件。 |
| 5. 旧HTTPの受領 | UNRESOLVED 0.41、実装 0.27 | 旧草案受領は保存成功後に受理する。旧Prismaの入力変換は未確認。 |
| 6. Rustの早期拒否 | NO_FIX 0.49、要件 0.37 | 現行の不正JSON拒否を維持する。通常の成功差は未確認。 |
| 7. JSONBとRunnerの状態 | UNRESOLVED 0.71 | 隔離DBでDB側の拒否を確認済み。旧Runnerへの失敗通知は生成経路と分けて追う。 |
| 8. 旧Prismaの変換 | UNRESOLVED 0.97 | DBの型検証は確定。認証済みの不正草案を注入したときの旧保存・通知は証拠不足。 |
| 9. 製品の修正要否 | UNRESOLVED 0.43、検証 0.84 | 通常生成の6入力を追加検証した。外部から注入された不正入力の状態差は未確定。 |

## Follow-up

通常経路で成立する不対文字列の入力が分かった場合に、旧Prismaの保存値とRunnerの受領状態を同じ隔離DBで比較する。
