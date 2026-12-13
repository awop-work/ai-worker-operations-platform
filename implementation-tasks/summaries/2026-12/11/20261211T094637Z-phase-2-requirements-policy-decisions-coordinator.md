# 第2リリース要件を01〜14章へ統合するための方針決定

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T09:46:37Z

## 実行結果

[前回のレビュー](./20261211T083236Z-phase-2-vs-current-requirements-review-coordinator.md)と、同じ版を3つに分けて照合した読み取り専用レビュー（[A](./20261211T085109Z-P2REQ-REVIEW-A-slot-1-attempt-01.md)、[B](./20261211T085200Z-P2REQ-REVIEW-B-slot-2-attempt-01.md)、[C](./20261211T085133Z-P2REQ-REVIEW-C-slot-3-attempt-01.md)）では、旧章を書き換えるだけでは解消しない論点が5つ残った。利用者と1つずつ決めた結果は次のとおり。要件ファイルはまだ編集していない。行番号は2026-12-11時点の版を指す。

### 1・2 GitHubの認証情報と非公開ファイルの本文

- 利用者のGitHubトークンは、AWOPにログインしている間だけサーバーで暗号化して保持する。ログアウトかセッションの失効で破棄する。
- トークンを使うのは、ログイン、連携時の権限確認、非公開ファイル本文の表示だけとする。本文は、閲覧者本人のトークンを使ってサーバーがGitHubから取得する。
- 非公開リポジトリの連携と閲覧にはGitHub Appを使い、ログインもそのGitHub Appで行う。利用者がこの認識でよいか確認したので、GitHubの公式文書と照らして確認した。
  - OAuth Appで非公開リポジトリを読むには、範囲の広い`repo` scopeが必要になる。
  - GitHub Appのユーザーアクセストークンが届くのは、「本人がアクセスできる」「Appに権限がある」「Appがインストールされている」の3つを満たす範囲だけである。これは[15章](../../../../requirements/17-second-release.md)L186の条件と一致する。
- 改訂する箇所：[01章](../../../../requirements/01-overview.md) §2.3、[02章](../../../../requirements/02-project-access.md) L63、[04章](../../../../requirements/04-workflow.md) L186、[09章](../../../../requirements/09-interface-and-artifacts.md) §15.3。

### 3 構成マップの更新とMap Change Approval

- Map Change Approvalを廃止する。
- Git差分、検証記録、Verified Impactが一致する場合は、これまでどおり自動で更新する。改名の前後で同じノードだと確定できれば、ノードIDも引き継ぐ。
- 一致しない場合や、ノードの同一性・統合・分割を確定できない場合は、現行のマップを保持する。承認は作らず、「未反映」の記録も残さない。後続のTaskが同じファイルを変更すれば、統合時の再解析で更新される。変更がなければ、次の手動再解析で取り込む。
- 改訂する箇所：
  - [04章](../../../../requirements/04-workflow.md) L243、[07章](../../../../requirements/07-conflict-and-gates.md) L292、[08章](../../../../requirements/08-maps.md) L20とL110〜L120、[09章](../../../../requirements/09-interface-and-artifacts.md) L59、[11章](../../../../requirements/11-release-plan.md) L51、15章 L246。
  - [AC-12](../../../../requirements/12-acceptance-scenarios.md)は、REQ-12-20-12のIDを残したまま内容を書き換える。

### 4 AWOPへの報告

- 顧客のProject Adminは、自分のProjectで改善チケットを作り、「AWOPに報告」で報告の対象にする。自分のProjectの外には書き込まない。
- バッチが報告対象を集め、管理側の画面に「お問い合わせ」として表示する。Project同士でデータを受け渡すわけではないので、Project分離（A-11）の例外は設けない。
- 運営者に見せるのは、手順名、症状、改善案と、報告元のProject名である。報告した管理者、顧客のコード、会話、Taskへのリンクは見せない。
- 改訂する箇所：
  - 15章 L113、L115、L146、[ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md) L373とL388。
  - 15章 L117は「Project名以外の顧客情報を含めない」に改める。
  - 02章 L95に、運営者が見られるのはお問い合わせだけであることを加える。
- 仮定：顧客に返すのは、バッチが集めた時点の「受付済み」だけとし、運営者から返答する機能は持たない。返す内容について利用者は明示していないので、最初に推奨した案で記録した。

### 5 devコンテナ版Runner

- 「対応済み」と表示するのは、Apple Silicon Mac上のLinux devコンテナだけとする。B-06にこの環境を追加する。Windowsは検証の後にDecisionを改訂して加える。15章 L160は、この方針に合わせて改める。
- Runner CLIの配布物には、Mac版と同じ水準の確認を課す。導入、更新コマンド、チームでビルド時に組み込む場合のいずれでも、初めて起動する前に配布元と整合性を署名とチェックサムで確認し、失敗したら中止する。SEC-02をLinuxにも広げ、署名の方式は設計で決める。
- 次の2点は、既存の要件から導いた解釈として記録した。
  - 登録情報はコンテナ内のAWOP専用の領域に保存し、Task中のAI CLIやリポジトリのコマンドから読めないようにする。これを適用できないコンテナでは実装Taskを受け取らない（[05章](../../../../requirements/05-local-runner.md) L46、L165、15章 L170〜L171）。
  - Mac版アプリで利用者が「更新する」を押して更新する方式に合わせて、B-06の更新手順と[C-06](../../../../requirements/13-decisions.md)を改める。確認なしの自動インストールは行わない。
- Taskに読み書きと通信の制限をかける方針は、15章 L176とドラフト L42ですでに決まっている。

## 変更Path

- `implementation-tasks/summaries/2026-12/11/20261211T094637Z-phase-2-requirements-policy-decisions-coordinator.md`（このSummaryのみ）

## 検証

- 各論点の根拠は、該当する行を原文で確認した。
- GitHubの公式文書は読み取り専用で取得した。対象は、GitHub AppとOAuth Appの違い、ユーザーアクセストークン、Appのインストール権限の説明である。
- 要件ファイルと検討ドラフトは編集していない。

## Findings

- 事実：組織のリポジトリ管理者が自分でGitHub Appを入れられるのは、AppがOrganizationの権限もRepository administrationの権限も要求せず、Organizationが管理者によるインストールを禁止していない場合に限られる。それ以外はownerによるインストールか承認が必要になる。そのため、15章 L188の「Organization全体の管理権限は不要」は、この条件付きでしか成り立たない。
- 未決（要件か設計で決める）：
  - GitHubまわり：ユーザーアクセストークンの期限が切れたときの扱い。本文のキャッシュ、サイズの上限、Secretの検査、閲覧の監査。AWOPのGitHub Appが要求しない権限と、ownerの承認が必要なOrganizationでの扱い。
  - 管理側の画面：ログインと権限。お問い合わせから、AWOP自身の改善提案（15章 L101）につなげる手順。
  - devコンテナ版Runner：Linux CLIの署名方式と、実行制限を実現する方式。
- 前回のレビューで挙げた未決事項は、今回は扱っていない。対象は、改善提案の手戻り、優先度とFIFO、通知、Markdownの下書き、マップの版の単位、専門性、負荷の目標である。

## Follow-up

- 01〜14章を改訂する。対象は次の3つで、着手するかは利用者の依頼を待つ。
  - 今回の決定。
  - 方針判断が要らないと整理した矛盾。初期解析の開始契機、再解析ボタンの例外、CLIでの未割当Taskの引受け、コメントの通知、Finalizerの「統合」が該当し、15章の記述に旧章を合わせる。
  - 既存の不整合。ZIPとDMG、Ubuntuの版、目次のAC件数が該当する。
