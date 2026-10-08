# AWOP-03-15: 通常の会話から仕様保存とTask作成を成立させる

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：requirements/03-request-contract.md 6.1、6.4、6.5、利用者追加指示
- 対応AC：該当なし
- 依存：AWOP-03-14

## 目的

通常の会話で依頼と回答を整理し、必要最小限の対象Repositoryによる仕様案を保存・承認して初期Taskを作成できるようにする。

## 対象

Protocol、Runner、Control Plane。既存Group Branchを使用し、既存未Commit変更を保持する。通常Sourceへの反映、Runnerの配布・インストール更新を含む。Commit・Push・PRは行わない。

## 対象外

禁止範囲の差し引き表現、長大会話・添付文書・MANUAL検証種別、障害復旧全般、自動分析・自動Map確定、ユーザーRequestの自動承認・新規作成。

## 設計と実装順

1. Protocol: MapとContractの正規相対Pathを揃え、Next.jsの実在文字を許す。通常の文章に含む改行を適切に扱う。対象外禁止指定・Scope親子重複・許可禁止競合はAI生成時に避け、勝手な契約修復で対象や権限を変更しない。
2. 会話中の回答を解決した確認事項として提案するoptional MetadataをDecisionへ追加する。questionIdとRequesterのconversation sequenceを参照し、Context内の実在未解決質問と後続回答をServer側で再検証する。AIの提案だけで別Requestの質問や存在しない回答を解決しない。既存REQUEST_ANSWERも維持する。
3. Runner: 生成制約、FILE/DIRECTORY引用、非変更候補の判定、システム問題は質問なしの返答を使用することを明示する。必要なMap不足をNO_CHANGEに置き換えない。
4. Runner停止にoptionalな限定済み検証Metadataを追加し、形式・対象・参照の失敗を生の返答や秘密値なしで説明する。Control Planeは同じ停止Metadataと保存結果で案内する。
5. Protocol→Runner/Control Plane→局所統合・固定Providerによる会話から初期Task作成→署名・公証と配布・インストール更新の順で受け入れる。
6. 通常経路の追跡で、承認後のTask Plan producerが未接続と確認された。既存の認証済み`/api/runner/v1/conversation/context`からAPPROVED Contractを取得し、CommandのRequest／Contract Version／digestと現在の登録・Session・対象Bindingを照合した場合だけ、既存の成功APPROVE ResultにTask Plan提案を付ける。Task作成は既存Server ingressに委ねる。承認やTaskをRunnerが作成する経路は追加しない。
7. 実Provider境界を通す検証で、ServerのAPPROVE proposalもResult保存だけでTask作成に接続していないと確認された。既存Result予約のTransactionで現在の承認・権限・Versionを再確認し、既存のTransaction-bound Task Plan Repositoryへ接続する。TaskとAPPLIEDを同時にcommitし、rollbackしたPlanをメモリcacheから返さない。省略されたTask名は表示用の1行だけを生成し、承認済みGoalは変更しない。

## Write Scope

- Protocol: `runner-api/task-contract-schema.ts`、`runner-api/request-intake-contract.ts`、`runner-api/runner-protocol-contract.ts`、対応Test。
- Runner: `src/runtime/request-intake-conversation.ts`、`src/runtime/cli-adapters/local-cli-adapter.ts`、対応Fixture／Test。
- Runner承認接続: `src/runtime/cli-adapters/approved-plan-context.ts`、`src/runtime/cli-adapters/runner-owner-cli-composition.ts`、`src/runtime/runner-conversation-production-host.ts`、`src/runtime/remote-cancel-production-host.ts`、`src/transport/conversation-transport-http.ts`、対応Test。
- Control Plane: `src/control-server/request/request-intake-result-ingress.ts`、`src/control-server/request/request-conversation-history.ts`、対応Context／結果Contract／Test。
- Control Plane通常文章の整合: `src/control-server/request/supervisor/supervisor-proposal-contract.ts`と対応Test。承認済みGoalとの一致を維持する。
- Control Plane計画範囲・永続入力の整合: `src/control-server/task-contract/scope-inclusion.ts`、`src/control-server/persistence/task-plan-repository-input.ts`と対応Test。通常Path／文章をTask作成まで同じ意味で検査する。
- Control Plane永続読取の整合: `src/control-server/persistence/task-plan-repository-mapping.ts`のoverviewのみ通常文章の改行を許す。Title・識別子・状態・Pathは厳格に検査する。
- Control Plane承認結果の接続: `src/control-server/request/request-plan-control.ts`、`src/control-server/request/request-production-composition.ts`と対応Test。既存Transaction-bound Plan Repositoryを利用する。
- 接続・検証に必要な既存Build設定、Protocol生成依存、Runner配布Version、Acceptance Artifact。

## 受け入れ条件

- [x] Aのみが必要な依頼でBを対象やforbiddenScopeへ増やさず仕様を保存できる。
- [x] 改行、動的ルート、新規子Path、Graphから対応Fileへの引用を使う通常の仕様が生成・検証できる。越境・秘密・架空参照・競合拒否は維持する。
- [x] 普通の会話で既存質問に回答した場合、根拠付き提案をServerが反映し、実際の未回答はDraft保存を止める。
- [x] Mapの取得問題だけで不要な質問を作らず、非変更候補のMap不足だけで一律停止しない。必要な不足は説明する。
- [x] 失敗を既知の項目・理由で説明し、保存されていない仕様を承認可能にしない。
- [x] 固定Providerと専用実Test DBで会話→仕様保存→Requester承認→初期Task作成まで検証する。認可・古い状態・不正回答参照も検証する。
- [x] 修正Runnerを署名・公証し、Downloadとインストールを更新して既存設定の保持を確認する。

## 検証

- Protocol Parser回帰、Typecheck／Build。
- Runner Subprocess／出力検証／Scope回帰、Typecheck／Build。
- Control Plane実DBの質問解決・保存rollback・承認・初期Task作成、変更Path Lint／Typecheck。
- 統合Snapshotの読取専用レビュー、配布物検証、設定保持、Download checksum。

## 完了結果

Protocol157件、Control Plane Unit57件とScope12件、隔離実DB91件、同一CompositionのProvider再適用2件が成功。Runner関連207件と最終Path安全性113件が成功。追加Path補強前の全Unitは829件中828成功、1件は署名済み使い捨てAppのTrash確認で対象外のためskip。最終0.1.46の実同梱Runtime44件、Production Build／型検査／Lint／読取専用レビュー／差分確認も成功した。

公証済み0.1.45候補は未配布のまま保持し、追加のPath検査を含む0.1.46を署名・公証した。稼働Source・Protocol依存61ファイルを変更前保存とhash照合付きで反映。Downloadとインストール／Applicationsを0.1.46へ同時更新し、署名、Runtime起動、HTTP200、checksum一致、設定8ファイル保持を確認した。

利用者の既存Request／Taskの作成・承認・再送、外部AIによる新規会話、Commit／Pushは行っていない。意味判断の精度は固定Providerの成功とは区別する。対象外の機能は追加していない。
