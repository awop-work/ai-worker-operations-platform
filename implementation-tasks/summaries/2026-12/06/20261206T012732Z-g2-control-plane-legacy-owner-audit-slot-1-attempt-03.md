# g2-control-plane-legacy-owner-audit 実行Summary

- Task: g2-control-plane-legacy-owner-audit
- Worker: slot-1
- Attempt: a1e68db2-9e3f-474e-85ba-6f9065ef2cd5
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-06T01:27:32.881Z

## 実行結果

ローカルで確認できた配布定義では、Control Plane は Staging で develop、本番で main を参照し、指定された source SHA がそのブランチの祖先であることを確認して Rust をビルドする。Staging の runtime 解決も Rust である。旧 CI の主要領域に対応する Rust 試験と実行条件を確認したが、旧ゲート全件との等価性、特に Human Gate の認可競合は照合を完了していない。したがって撤去可能と判定するには追加確認が必要。配布・撤去・受入試験は実行していない。

## 変更Path

- なし

## 検証

- git cat-file / git show / git diff: 中央の基準 commit 4de47f096d3308fdaf5f2e0edaf6441dbb16f268 はローカルに存在。指定した配布 workflow、release.rs、action、staging・production 配下は基準 commit と作業ツリーの間に差分なし。中央 HEAD は 1b4d7967a89e55a57ed8a07c58ef19822430d8a9。Control Plane HEAD は 3dc0c73554354d78095da29ef63d72f339b6bad8 で、CI・Rust 試験・package.json を含む未コミット変更があるため、以下の Control Plane の観測は作業ツリー版。
- 中央 release 定義、workflow、release resolver、service unit の読取: deployment/staging/release.json:9-11 は develop、deployment/production/release.json:9-11 は main。tools/awop-ops/src/release.rs:139-144 は Control Plane に runtime=rust、ref=branch を出力する。両 workflow の :93-115 は対象を解決し、指定 SHA の祖先関係を検証して checkout する。Staging workflow :176, :256, :290 は Node 分岐、:397-402 は Rust 分岐。本番 workflow :394-399 は Control Plane を Rust action へ渡す。.github/actions/build-rust-control-plane/action.yml:55-72 は locked fetch 後、ネットワークなしで release build と二重 packaging の比較を行う。両環境の deployment/*/systemd/awop-control-plane.service:21 は Rust binary を優先し、存在しなければ旧 Node/Next.js へフォールバックする。
- 配布 DB 検証と旧依存の読取: deployment/staging/README.md:121,129 と production/README.md:65,111 は migration 計画・適用・起動後検査、受付停止と残件検査、旧版への切戻し条件を記載する。production/remote-preflight.sh:362-407 は migration 履歴と checksum を照合する。Rust 配布でも action.yml:76-78 は bootstrap Node を渡し、remote-preflight.sh:382 は Node で manifest を検査するため、Node 全体を不要とは判断できない。Control Plane package.json:12-15,24 は通常 dev/start を Rust とし、旧 Next build は build:web として残る。package.json:18-23,29-33,53-56 と CI :246-283 には旧 TypeScript の保守・DBゲート用ビルドと試験が残る。固定比較器については docs/migrations/rust/compatibility-matrix.md:50 が G2 の撤去対象と記録する。
- Control Plane CI と Rust 試験名・属性の読取: 作業ツリーの .github/workflows/ci.yml:3-5,18-27,29-68 は PR と手動実行で Rust contract を実行し、check がその成功を要求する。同 :83-107,180-183,202-213 は分離 PostgreSQL、migration 適用、ignored 試験の明示実行と直列化を指定する。runner_session_http.rs:175,590,630,655 に失効・rollback・接続競合・credential 更新競合、liveness_database.rs:9 に heartbeat 競合、restore_database.rs:10 に復元競合と旧作業失効、browser_auth_http.rs:57,186,199,1831,4081 に Cookie/CSRF と Human Gate の確認がある。これらは ignored であり通常 cargo test の成功だけでは DB ケースの実行を示さない。旧 critical_database_gates は ci.yml:228-283 で PR 時に実行され、旧認証・失効・Human Gate 認可競合・復元などを列挙する。

## Findings

- 報告（未検証）: 旧 Human Gate 認可競合ゲート（Control Plane .github/workflows/ci.yml:277）に対し、Rust browser_auth_http.rs:186,199 が呼ぶ Human Gate と決定の試験は確認できたが、同じ認可変更との競合を検証する Rust ケースの対応は確認できていない。旧ゲートを削除する前に競合条件と不変条件を照合し、不足があれば Rust の必須 DB 試験で補う必要がある。

## Follow-up

- 旧 critical_database_gates の各試験について、認可・失効・競合・復元・Human Gate の不変条件を Rust 試験名と CI 実行条件へ一対一で照合する。今回確認した試験名は対応候補であり、全件の等価性を示すものではない。
- G1 の CI と実 Staging 受入で対象 SHA、Rust release、migration・health・受付停止・切戻しを確認する。現時点で Staging の実測や本番の稼働状態は確認していない。
- 撤去順の提案: Rust の必須 DB ゲートと G1 受入を確定し、旧 CI 比較器・ゲートを対応証拠に基づいて置き換える。その後、旧起動入口と切戻し要件を整理し、最後に編集・配布・DB 検証が依存する TypeScript／Node 資産を個別に判定する。
