# review-runner-setup-dec03h 実行Summary

- Task: review-runner-setup-dec03h
- Worker: slot-3
- Attempt: 3af5f968-a430-4a43-b998-c6175025184c
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T18:11:07.846Z

## 実行結果

固定版 84ab9b8 と f25d5bc の repository setup を読み取り専用で照合した。既存の18条件は一致済みだが、資格の再確認と通信時間に差があり、実ホストでの動作や旧ライブラリ注入経路には未検証部分がある。

## 変更Path

- なし

## 検証

- git show 84ab9b8 / f25d5bc の対象ソースと既存比較記録の確認: 読み取りのみ。既存比較の再実行、テスト、外部接続、DB操作は行っていない。git は一時キャッシュを作成できない警告を出したが、対象ソースは取得できた。

## Findings

- 報告（未検証）: 一致・既存比較: docs/migrations/rust/2026-11-30-parity/repository-registration.md と runner-repository-setup-stages.tsv は、一覧取得、選択、認可、保存、同意、通知の18条件で戻り値・保存有無・送信順が一致したと記録している。通信、Git、永続化は試験用応答であり、実 Git・Keychain・VPS の検証ではない。
- 報告（未検証）: 通常経路: 旧 src/runtime/main.ts:1531 は引数が単独の場合に stdin を読み runRunnerRepositorySetupShell を呼ぶ。Rust crates/awop-runner/src/main.rs:559 と runtime/app.rs:174 は同じモードを RepositorySetup::execute に接続する。旧 runner-repository-setup.ts:122,196,226,238,260,278,284 と Rust identity/repository_setup.rs:178,231,278,372,382,385,391 は CATALOG、AUTHORIZE、二度の Git 照合、保存、同意、通知を追跡できる。18条件以外の各異常分岐の同等性は未確定。
- 報告（未検証）: 差・資格の再確認: 旧 runner-repository-setup.ts:202–214,265–270 は最初に資格を取得し、保存前には登録情報の一致を確認する。Rust repository_setup.rs:360–370 と runtime/app.rs:220–249 は保存前に資格の有無を再取得し、各要求時にも資格を取得する。途中で資格が失われた場合、Rust は保存前に CREDENTIAL_UNAVAILABLE、または要求時に SERVER_UNAVAILABLE を返し得る。既存 repository-registration.md も保存前の差を明記している。
- 報告（未検証）: 差・通信期限: 旧 runner-repository-setup.ts:217–220 は CATALOG／AUTHORIZE に30秒、通知にも同ファイル:286–291 で30秒を指定する。Rust main.rs:39,210–221 と runtime/app.rs:258–265 は setup の HTTP に10秒を渡す。応答が10秒を超え30秒以内の条件では Rust が先に失敗し得る。実通信での比較は未実施。
- 報告（未検証）: 同時処理: 旧 runner-repository-setup.ts:194–200,296 と Rust repository_setup.rs:36–44,166–176 は同一インスタンス内の重複を INPUT_INVALID で拒否し、終了時に解除する。旧 tests/unit/runner-repository-setup.test.ts:157–163 はその旧挙動を示す。一方、通常 CLI は旧 shell と Rust main が呼出しごとに新しいインスタンスを作るため、このガードは別プロセス間の排他を証明しない。共有保存先への同時実行は既存18条件から判定できず、両固定版で実際の保存競合と最終状態を比較する必要がある。
- 報告（未検証）: 公開出力: 旧 runner-repository-setup.ts:301–313 と Rust runtime/app.rs:174–200 は結果 JSON を stdout に出し、incomplete を終了コード1、それ以外を0とする。入力とローカル root は成功結果に含めず、旧の非公開入力に関するテストは tests/unit/runner-repository-setup.test.ts:257–266 にある。全エラー、信頼ルート不備、追加 CLI 引数および入力サイズ境界の実プロセス出力は既存18条件だけでは確認できない。旧 main.ts:1531–1538,1570–1573 と Rust main.rs:559,635–637 を使って標準出力・標準エラー・終了コードを比較する必要がある。
- 報告（未検証）: 旧ライブラリ注入口: 旧 runner-repository-setup.ts:43–49,189 は state store、credential factory、binding store、fetch、Git を注入でき、tests/unit/runner-repository-setup.test.ts:203–226 は疎配列や Proxy など JSON では表現できない値も扱う。Rust repository_setup.rs:17–34 は trait による注入を提供するが、入力は serde_json::Value であり、その JavaScript 固有の入力空間とは一致しない。製品 CLI の JSON 経路と旧ライブラリ直接利用を分け、直接利用の互換性が必要か確認したうえで、必要な注入条件を比較する。
- 報告（未検証）: 提案・未検証: 通常 CLI の不正入力、登録変更の各時点、資格消失、Git identity の各失敗、保存・同意・通知の競合、別プロセス同時実行、10〜30秒の応答、公開出力を固定版で追加比較する。既存の一致済み18条件の再実行は不要。

## Follow-up

- なし
