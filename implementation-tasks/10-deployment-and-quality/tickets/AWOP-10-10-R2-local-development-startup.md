# AWOP-10-10-R2: ローカル開発のControl Plane起動

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 関連親チケット：AWOP-10-10
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) のローカル開発・起動と [05](../../../requirements/05-local-runner.md) のHTTPS通信境界
- 依頼根拠：2026-09-30の利用者によるローカルWeb／Control Plane起動エラーの修正依頼
- 依存：AWOP-10-10-R1（DONE）
- Execution Repository：`awop-control-plane`
- Environment Profile：`none`

## 目的と確認済み原因

READMEと環境設定例が案内するHTTP loopbackの開発起動で、Runner認証のHTTPS条件が `RUNNER_AUTHENTICATION_UNAVAILABLE` を投げ、Ownerが `AUTH_SERVER_RUNTIME_OWNER_START_FAILED` に包んでControl Plane全体を停止する。ローカルPrisma Client再生成と既存Migration適用はCoordinatorが完了したが、起動失敗が残る。

既存のHTTPS Runner契約を緩和せず、文書化されたローカル開発方法と起動構成の不整合を最小限で解消する。HTTP Runner通信を許可する修正、証明書検証無効化、偽のHTTPS originを設定する回避は不可。安全な開発構成が既存契約から成立しない場合は、理由と最小のローカルHTTPS起動案をpartial Reportへ返す。

## Write Scope

- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/auth/server-bootstrap.ts`（開発構成の分離が必要な場合だけ）
- `src/instrumentation.ts`（起動構成の選択が必要な場合だけ）
- `src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`（HTTP開発時の明示的なRunner利用不可構成だけ）
- `tests/unit/awop-02-01-auth-server-production-runtime.test.ts`
- `tests/unit/auth-server-runtime-owner.test.ts`
- `tests/unit/awop-10-10-r2-local-development-startup.test.ts`（既存Testで表現できない場合だけ）
- `README.md`
- `.env.example`

## 受け入れ条件

- [x] ローカル開発の起動方法が実装と一致し、Control Planeの起動とHealth成功を確認できる
- [x] HTTPでのRunner認証・Pairing・Credential受領を許可せず、ProductionのHTTPSとCredentialのfail closedを維持する
- [x] 既存の認証・認可を迂回せず、開発構成で利用できないRunner機能は利用不可のまま明示する
- [x] 必要な認証設定・Prisma Client生成・Migration・Webpack指定を含む起動手順が、実在するCommandだけで示される
- [x] 対象Unit Test、対象Typecheck、変更Path Lint、差分検査が成功する

## 開始確認と実行制約

全WorkerはIDLE。Control Plane Session Worktreeはclean、Branch `coordination/awop-11-02-c0`、Base `52dd8c3`、統合先はdevelop。局所Follow-upとして既存Sessionで作業し、他Ticketの成果を変更しない。通常CheckoutのSourceは `0a538c5` と古いため、Coordinatorは修正の引渡し時に現行との差を確認する。

Workerは実Credential、通常Checkoutの.env／opt、外部サービスを使用しない。合成CredentialとTestダブルで起動境界を検証する。実ローカルDB・Health確認と利用者Checkoutへの引渡しはCoordinatorが所有する。Install、Commit、Push、PR、Deployは今回のWorker割当に含まない。

過剰なTest追加・全体Buildの反復は不要。起動成功とHTTPS拒否境界の必要最小限の検証に絞る。Workerは正式TicketやSummaryを書き換えない。

## attempt 1回収と継続

partial Report、実差分なしを確認して回収した。確認済み原因を再調査せず、上記CompositionのScopeを追加して修正する。開発のHTTP loopbackではRunner機能を利用不可として起動し、Runner認証・登録・Pairing・Credential受領を成功させない。HTTPS構成には既存の本番配線を使う。開発以外やloopback以外のHTTPは起動を安全に拒否する。環境選択はProduction Runtime境界で集中管理し、RunnerのHTTPS検証を削除・緩和しない。実装可能な通常修正としてIN_PROGRESSを維持し、Workerが対象Unitと否定境界を確認後にCoordinatorが実Healthを検証する。

## attempt 2回収・実起動確認

7ファイルの差分とpartial Reportを確認して回収した。環境判断はProduction Runtimeへ集中し、HTTP loopback developmentだけUnavailable transportを使用する。Runner認証、登録、Credential、Task／Cancel処理は専用の利用不可Errorを返す。HTTPS経路と本番のCredential拒否は維持される。既存Unit Test 6件とOwner 9件、対象Typecheck、Lint、差分検査は成功。

Coordinatorは既存のローカルDBとCredentialを使用し、修正済みSession WorktreeでWebpack開発起動、`/api/health` HTTP 200、一時サーバー停止を確認した。通常Checkoutは別のmain Snapshotであり、Source差分の3-way事前確認で競合したため、通常CheckoutのSourceは変更しない。利用者への実行先はWebと同様に修正済みのSession Worktreeとする。必要なローカル設定はGit対象外の `.env.local` に保存し、秘密値を表示していない。比較用Patchは削除済み。

次attemptはこのCoordinator実HealthをEvidenceとして採用し、同一Snapshotの成功済みTestやHealthを再実行せず、現在の差分・Scopeを最終確認してcompleted Reportを返す。追加機能・通常mainへのPort・Commit・PRは今回の割当に含まない。

## 最終受入確認

attempt 3のcompleted Report、7ファイルの最終差分、Scope、局所検証15件、Typecheck／LintとCoordinatorの実Health 200を照合した。Source／Testはattempt 2と同一であり、最終変更は文書の資格情報Directoryの例だけ。HTTPのRunner認証を有効化せず、開発loopback以外を拒否する境界を確認した。保存済みローカル設定は実起動時の設定と一致し、Git対象外かつ秘密値を表示していない。PR・Commit・Staging変更は未実施。
