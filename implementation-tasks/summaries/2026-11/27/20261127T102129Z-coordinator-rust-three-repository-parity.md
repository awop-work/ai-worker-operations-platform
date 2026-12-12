# Control Plane・Protocol・Runner の旧版との機能差

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`、`protocol`、`runner`
- Updated At: 2026-11-27T10:21:29Z

## 実行結果

[機能台帳](../../../../research/migrations/rust/feature-inventory.md) に従い、Control Plane `26d945574c212d03804845a25b5774eaf7e9a23f`、旧 Protocol `11c5bc6ea5aac5b6b335536417daa01259e966be`、Runner `84ab9b88b281af2aac237c1239f0b1e0951f273a` に対して、現行ソースとローカル配布候補を比較した。両 Rust 製品の共有契約は `529b0604741e1a0a2aecc2216fad9d601eb772d6`。旧版との機能差が残る。

| 対象 | 差分と証拠 |
| --- | --- |
| Control Plane C1 HTTP | 固定旧版の Next.js メソッド補完は `OPTIONS` に 204 を返し、`Allow` に `OPTIONS` を含めた。Rust 配布候補の `/api/health` と `/api/runner/v1/initial-analysis/messages` は両方とも 405。旧版は再利用した Next.js の実装、Rust は隔離した実 HTTP を確認。対象の Rust ソースは `crates/awop-control-plane/src/http.rs`。 |
| Control Plane C7 初期解析 | 旧版の Draft 検証を通る 3,099,919 バイトの CodeGraph を Rust は本文の既定 2 MiB 制限で 400 とする。有効な大きい解析結果が保存処理に進めない。[再現記録](../../tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261127T093540Z-coordinator-rust-initial-analysis-size-parity.md) |
| Control Plane C8 定期バックアップ | 旧版の `runScheduledBackupRetention` は期限・世代生成・成功世代削除をつなぐ。Rust は手動取得・復元と純粋な保持判定まで。旧版の常駐起動経路から呼ばれた証拠も未確認。[照合記録](../../tickets/10-deployment-and-quality/AWOP-10-03-R6/20261127T093540Z-coordinator-rust-backup-scheduler-parity.md) |
| Control Plane C8 外部バックアップ用出力 | 旧版の `src/control-server/backup/backup-retention.ts` と `backup-generation-transfer.ts` に、承認を照合し、検証済み世代を外部保存用に暗号化する処理がある。Rust の保存・復元と配布候補 `awop-db` に対応する出力入口を確認できなかった。旧版で実外部送信まで実行されていたという証拠は未確認。 |
| Protocol P2・P3 文字列 | Node 版で受理される単独の UTF-16 サロゲートを含む JSON は、Rust の通常の JSON デコードで拒否された。Pairing Code 2件、CodeGraph 表示名1件で再現した。発行される Pairing Code は ASCII。生 JSON の Digest では同種の入力も一致した。[P6 の比較記録](../23/20261123T151642Z-coordinator-rust-p6-acceptance.md) |
| Runner R4・R8 CLI | `task finalize`、`install --distribution`、`unregister` は固定旧版 CLI が処理先を呼び、Rust 署名済み候補では終了コード1。App 画面からの導入・解除および常駐 Finalizer の別入口は現行コードに存在する。[比較記録](../../tickets/09-interface-and-artifacts/AWOP-09-22-C3/20261127T093540Z-coordinator-rust-cli-entrypoint-parity.md) |
| Runner R8 署名済み配布の生成入口 | `.github/workflows/runner-release.yml` が `npm run release:bundle` と旧署名処理を呼ぶ。`packaging/release.ts` は TS のコンパイル出力を取り込む構成を維持しており、通常の配布ワークフローに Rust の梱包経路は未接続。ローカルの署名済み Rust 候補では更新と切戻しを検証済み。[署名済み候補](../../tickets/05-local-runner/AWOP-05-10-R6/20261125T115243Z-coordinator-rust-recovery-signed-dmg.md) |

## 変更Path

製品ソースの変更なし。

## 検証

- Control Plane の台帳96操作を、検証済み Linux 配布候補の `operations.json` と正規化した method/path で全件照合した。96件を登録済みと確認し、追加は実行直前の Lease 照会1件。以前の [C1〜C10 のローカル受入記録](../../tickets/10-deployment-and-quality/AWOP-10-02-C0/20261127T092236Z-coordinator-control-plane-local-complete.md) に、この機能差の照合結果を補足する。
- 隔離 Linux と新規 PostgreSQL に SQL 79件を適用し、2種類の初期解析本文と2経路の HTTP `OPTIONS` を実行した。旧版の初期解析はテスト用の認証・保存先を用いた。小さい本文は旧版と Rust が共に認証段階に進んだ。
- 固定旧版 TypeScript と現行 Rust Protocol について、Origin、Pairing、CodeGraph、Transport Connect、Digest の合成入力85件を追加比較した。上表の3入力で差が出た。固定旧版から現在までの `common`、`browser-api`、`runner-api` の TypeScript 差分は Lease 照会と公開 export の追加。
- Runner では固定旧版の CLI の正規処理先を合成応答で置き換え、Rust の署名済み更新候補を隔離 HOME で起動して終了コードを照合した。Git、導入、登録解除の副作用は試験に含めていない。

## Findings

- Runner の通常起動時に実 Task を実行できることは、本調査の試験では確認していない。固定旧版・Rust とも、検証済みのローカル VM は明示的な試験構成。Rust の `InstalledArtifact` には検査・送信試験があるが、通常常駐処理での自動送信元は確定していない。旧版でも自動送信元は未確認。[VM の試験](../../tickets/05-local-runner/AWOP-05-11-C6-R10/20261125T083236Z-coordinator-rust-vm-guest.md) [Artifact の試験](../../tickets/09-interface-and-artifacts/AWOP-09-09/20261125T085749Z-coordinator-rust-artifact-send-retry.md)
- API ごとの全入力・状態遷移および実 Runner、Control Plane、Web を組み合わせた通し動作は未確認。今回確認した範囲から、3リポジトリの完全な機能同等性は受入できない。

## Follow-up

上表の観測済み差分を修正対象として扱い、実サービスの通し試験では通常起動から Task と Artifact の生成・送信までを確認する。
