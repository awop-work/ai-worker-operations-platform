# AWOP-10-10-R1: W25ローカルAuth起動Gate

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：[10 デプロイ構成と非機能要件](../../../requirements/10-deployment-and-quality.md) 17.1、[Staging開始Gate](../../phase-1/EXECUTION_ORDER.md#staging開始gate)
- 対応AC：Release Readiness
- 関連チケット：AWOP-10-10
- 依存：AWOP-01-01、AWOP-09-11、AWOP-12-04、AWOP-12-06（いずれも受入済み）
- Execution Repository：`awop-control-plane`
- Environment Profile：`none`。実DB・Web疎通の最終確認はCoordinatorが専用ローカル環境で行う

## 目的

W25ローカル統合Gateで確認した、Production Auth OwnerのCredential Fileを使う標準起動失敗を再現し、原因がSourceにある場合だけ最小修正する。

## Write Scope

- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`（原因がOwner境界にある場合だけ）
- `tests/unit/auth-server-runtime-owner.test.ts`（既存Testへの最小追加が適切な場合だけ）
- `tests/unit/awop-10-10-r1-local-auth-startup.test.ts`（新規Testが必要な場合だけ）

割当Control Plane Worktreeには他Ticketが所有する未Commit差分がある。特にAuth SourceのArtifact配線を保持し、変更前に現差分を照合する。同じFileの既存Hunkを書き換える必要があれば推測で進めず、原因と必要範囲を`partial` Reportへ返す。

## 対象

- [x] Credential Fileを使う標準起動とDB Clientを直接注入する起動の差を、合成Credentialと専用ローカルDBで原因まで切り分ける
- [x] Sourceが原因と確認された場合だけ、標準起動を修正し、失効・欠落・不正Credentialのfail closedを維持する
- [x] 局所Testで標準起動、注入起動、不正Credentialの境界を固定する

## 対象外

- HTTPS必須のRunner認証境界の緩和、Runner、Web、Caddy、外部Staging、実Credentialの使用
- 10-10の実VPS・DNS・証明書検証、W25全項目の受入判定

## 受け入れ条件

- [x] 合成Credential Fileを使用したProduction Auth Ownerが、HTTPS originと専用ローカルDBで起動できる
- [x] DB Client注入経路と標準経路の差を説明でき、欠落・不正Credentialは起動を安全に拒否する
- [x] 局所Test、対象Typecheck、`git diff --check`が成功し、秘密値・Raw LogをEvidenceへ含めない

## 検証

- [x] 標準起動とDB Client注入の差を示す対象Test（skip 0）
- [x] Credential拒否の否定Testと対象Typecheck
- [x] Coordinatorによる専用`awop_test`・合成Credentialのローカル起動再確認

## 再現Evidence（2026-09-25）

Control Planeの最新`main`で、専用`awop_test`をresetし51 Migrationの適用状態を確認した。合成HMAC Credential、DB Credential File、HTTPS originでProduction Owner標準起動は`AUTH_SERVER_RUNTIME_OWNER_START_FAILED`となる。同じDBへClientを直接注入すると起動する。Auth CompositionとRemote Cancel Compositionは単独で成功した。最初のHTTP origin試行はRunner認証の既定HTTPS条件により拒否されたため、標準起動の再現条件には含めない。根本原因は未確定であり、Source修正を推測しない。

## attempt-01回収後の原因確認（2026-09-26）

WorkerはOwner Unit TestのPrismaダブルに既存Task Transportが要求する`$transaction`を追加し、対象8件、関連5件・4件、対象Typecheck、差分検査を通した。Production Sourceは変更していない。Coordinatorが専用`awop_test`で再調査したところ、最初の合成DB Credential Fileにはユーザー名とパスワードの環境変数表記が文字列のまま残っていた。同Fileを明示的なPrisma datasource URLとして渡すとDB認証に失敗する。専用Test DB用の値を試験環境内で展開して新しい一時Credential Fileを作ると、同じHTTPS originと合成HMAC Credentialで標準起動・Client注入起動はいずれも成功した。欠落Credentialは構成時に拒否され、未展開Credentialは起動時に拒否された。秘密値・Raw Logは記録していない。

標準起動の失敗原因は試験用Credential生成手順であり、製品Source修正は不要。次attemptではWorkerがOwnerダブル差分と対象局所Testを最終確認し、Sourceを変更せず`completed` Reportを返す。Coordinatorの実DB比較結果を受入Evidenceとし、W25のWeb→Control Plane疎通は親Ticketで継続する。

## 最終受入（2026-09-27）

attempt-02の`completed` Summaryで、Production Sourceを変更せずPrisma Testダブルの`$transaction`を保持したこと、対象8 Test（skip 0）、対象Typecheck、差分検査の成功を確認した。専用`awop_test`と合成Credentialによる標準起動・Client注入起動の成功、欠落・未展開Credentialの拒否は上記Coordinator実測に基づく。現行Control Plane `main`の対象Testも8件すべて成功した。本Ticketの受け入れ条件を満たすため`DONE`とし、Web→Control Plane疎通と実Staging受入はAWOP-10-10で扱う。
