# AWOP-09-19-C19-R1: プロジェクト構成の初期分析設定修正

- 状態：DONE
- 優先度：P1
- 見積もり：6人日（子3件）
- 対応要件：`requirements/08-maps.md` §13.7–13.9、`requirements/05-local-runner.md` §8（Provider通信）、`requirements/09-interface-and-artifacts.md` §14.1
- 対応AC：本Ticketの受け入れ条件
- 依存：AWOP-09-19-C19、AWOP-09-19-C5、AWOP-09-21-C10、AWOP-09-21-C12-D2（既存契約）
- Group Branch：coordination/runner-setup-copy-20261002
- 所有者：今回の利用者依頼を担当するCoordinator

## 目的

プロジェクト構成で有効なRepositoryを選び、正しい基準コミット・Runner・認証済みAIの状態に基づいて初期分析の開始可否を表示・確認できるようにする。

## 対象

- [x] D0：連携時のcommit保存、解除済み除外、Repository／Runner選択の読取APIとAI条件の接続
- [x] D1：複数Repositoryの選択と選択対象に一致した開始条件・状態表示
- [x] D2：結合、DB否定系、独立レビューと利用中のローカル開発Sourceへの反映確認

## 対象外

Task作成チャットのR68〜R71、初期分析の自動開始、解除履歴の削除、既存Repositoryの無断再連携／commit書換え、GitHub権限変更、外部公開、公証、Runnerのインストール、Commit／Push。

## 受け入れ条件

- [x] 解除済みRepositoryは開始対象・選択候補に出ず、保存済み履歴を保持する。
- [x] GitHub連携成功時に検証した基準Branchの先頭commit SHAを保存する。確認失敗や認可失効では登録しない。
- [x] 現行要件どおりProject単位のProvider／Adapter許可を必須にせず、選択Runnerの現在のsessionに結び付く設定済みCLI利用状態を用いる。不明・未認証・古い状態を利用可能とみなさない。
- [x] 複数の有効RepositoryとRunnerから選択でき、条件取得・確認Dialog・開始POSTが同一の対象を扱う。解除・権限変更・session失効を開始時に再確認する。
- [x] DISABLED等を日本語表示し、commit未確認、連携解除、Runner未許可、AI未設定を区別する。
- [x] 必須DB／認可／状態競合検証とWeb interaction検証のEvidenceを確認する。外部実測の未実施を明示する。

## 実装メモ

調査では解除済みai-docがID順に選ばれていた。有効なawop-demoはRunnerに許可済みでローカルmainも存在するがcurrentCommitShaがnull。GitHub確認処理はcommit SHAを取得して破棄している。旧Provider permission記録は現行のRunner認証済みCLI要件に接続し直す。これらの事実を一般的な仕様へ拡大しない。

## 子Ticket

- [D0](./AWOP-09-19-C19-R1-D0-analysis-setup-api.md)：API・永続化、3人日
- [D1](./AWOP-09-19-C19-R1-D1-analysis-repository-selection.md)：Web、2人日。D0の読取契約確定後
- [D2](./AWOP-09-19-C19-R1-D2-analysis-setup-acceptance.md)：統合受入、1人日。D0／D1後

## 最終受入

通常のAPI／Web Sourceへ反映し、型検査、API unit72件、Web29件、専用PostgreSQL lifecycleを確認した。Commit／Pushなし。外部通信・実ブラウザ未確認と既存commit未保存の条件を含むEvidenceは `acceptance-artifacts/project-analysis-setup/acceptance.md` を参照する。
