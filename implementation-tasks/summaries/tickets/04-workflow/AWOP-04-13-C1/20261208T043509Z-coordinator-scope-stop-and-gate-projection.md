# AWOP-04-13-C1 スコープ停止とブラウザ承認

- Worker: Coordinator
- Attempt: 手動記録／旧結果継続ゲートの第11ケース
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T04:35:09Z

## 実行結果

契約内・契約外のスコープ追加と、直接受理・Safety Queue経由の組み合わせ4件を専用PostgreSQLで確認した。承認待ち時の対象バージョンと停止範囲を保存し、検証済みCheckpointが付いた時点でLeaseを解放した。承認・拒否をブラウザAPIで記録してもTaskの書き込み範囲は変わらなかった。

保存済みのScope Gateには表示用ラベルが入っており、ブラウザAPIが判断の選択肢として読み取れなかった。永続レコードから現在と追加申請のリポジトリ相対範囲、承認・拒否の選択肢、証跡参照を返すよう修正した。承認者本人、権限、対象バージョンの既存チェックを使う。

## 変更Path

- Control Planeの `crates/awop-control-plane/src/browser_gates.rs`
- Control Planeの `crates/awop-control-plane/src/human_gate_write.rs`
- Control Planeの `crates/awop-control-plane/tests/browser_auth_http.rs`
- specの `docs/migrations/rust/feature-inventory.md`

## 検証

- `90c0bd4` に対象差分を重ね、81件の移行を適用した専用PostgreSQLで `session_http_matches_cookie_csrf_and_persisted_transition` が1件成功。今回の4分岐で失敗・無視は0件。試験用DBとロールを片付けた。
- 差分をControl Planeの登録作業ツリーに適用した。対象3ファイルは試験したコピーと一致し、`rustfmt --check` と `git diff --check` は成功した。
- 登録作業ツリーで `cargo +stable test --no-run --test browser_auth_http --locked --offline` が成功した。専用DBでの実行は上記の固定コピーで行った。
- 連続試験では、別の前提条件検査が作成したブラウザ非対応の合成Gateが一覧に混ざった。作成した検査の終了時に、その合成Gateだけを片付けるよう変更した。

## Findings

- 旧TypeScriptのScope停止とRustのScope停止は同じネスト形式でGateを保存する。旧TypeScriptのブラウザ投影も正規の選択肢を最上位から読む。Scope Gateの正規判断という要件に沿ってRustのブラウザ境界で補正した。Specialistの報告は旧ブラウザ経路の照合未完了のため `changes_requested` とし、Coordinatorが旧経路を確認した。[保存形式の照合](../../../2026-12/08/20261208T042911Z-review-g2-scope-gate-persisted-contract-slot-1-attempt-01.md)
- 内容を変更した再送、不正なCheckpoint、旧セッションを指定した結果を拒否した。承認後のScope拡張と再開はこの試験の対象外であり、既存の契約・Map・競合・割当の照合に従う。

## Follow-up

- Verified Impactから生成した同一SnapshotでのFinalizer配信、正規CLI受領から後続処理までの回帰、統合版の必須CIが残る。旧ゲートの撤去はそれらとG1の受入に従う。
