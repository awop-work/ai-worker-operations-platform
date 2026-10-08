# AWOP-03-10: 仕様チャットから影響範囲を確認

- 状態：DONE
- 優先度：P1
- 見積もり：3.5人日
- 対応要件：requirements/03-request-contract.md、利用者提示「AWOP 仕様チャット × Impact Map 最小要件」
- 対応AC：該当なし（利用者追加指示）
- 依存：AWOP-03-09-D0、AWOP-03-09-D1

## 目的

仕様検討中に、現行マップ・コードグラフ・解析情報と会話を使って影響箇所を確認できるようにする。

## 対象

Protocol、Control Plane、Runner、Web。既存の専用Group Branchを使用し、03-09とは別の成果として管理する。

## 対象外

Impact Map永続化、新しいRequestImpactDraft、会話更新時の自動解析、解析結果のSTALE管理、TaskやMapへの自動反映、新しいHuman Gate、結果の確定・承認、複雑なグラフ描画、Commit・Push・PR。

## 受け入れ条件

- [x] 仕様チャットで手動の「影響を確認」を実行できる。既存の本人Runnerと許可済みRepositoryを使用する。
- [x] 現行マップの構成要素、コードグラフの要素・関係、解析情報、現在の会話を安全で上限のあるContextとして渡す。未確定・越境・秘密情報を渡さない。
- [x] POST /projects/{projectId}/requests/{requestId}/impact-analysisを追加し、既存のOperation輸送・冪等性を再利用する。参考結果の取得でRequest、Contract、Task、Mapを更新しない。
- [x] 名称、Repository名、関連Path、理由をチャット横に一覧表示し、選択して詳細を確認できる。変更が必要な候補と参照のみの関係を区別する。
- [x] 不明な参照、別Project・利用者・Session、失効した許可を拒否し、取得中・失敗・該当なしを区別する。マップが不十分な場合は不足を表示する。
- [x] Protocol、API認可と非更新、Runner、Webの関連検証を通す。外部AIの意味判断の精度を構造検証の成功と混同しない。

## 実装メモ

読取専用REQUEST_IMPACT_ANALYSIS Operationを追加する。既存のOperation記録は輸送・重複排除のみで使用し、Impact Mapとして保存しない。初回POSTは受付とOperationキーを返し、同じキーのPOSTで結果を再取得する。仕様の対象Repository確定は既存のContractとRequester承認で行う。03-09の候補判断を自動上書きしない。

## 検証

- [x] 信頼境界のParser、参照検証、重複要求、所有者・許可拒否。
- [x] 非更新APIと認証済みResultの統合検証。
- [x] 手動操作、一覧・詳細、待機・失敗状態の画面検証。

子Ticket: D0（Protocol）、D1（Control Plane）、D1-A（API境界）、D2（Runner）、D3（Web）。D1とD1-AはWrite Scopeを分離して受入する。

## 実反映（2026-10-07）

Protocol143件、Control Planeの実Test DB66件とUnit/API40件、Runner新規35件と既存関連79件、Web新規10件、配布候補55件が成功。Control Plane/WebのProduction Buildと読取専用Waveレビューを受入。利用者許可後に署名・公証済みRunner0.1.41を配布と新規インストールへ反映し、通常Source・依存と保存項目の追加を完了した。

旧Runnerは利用者がアンインストール済みだったため、通常の再登録が必要。Native Appを開いたが、画面操作ツールの起動失敗により登録画面の操作と実Webの目視は未実施。利用者のRequestへ新しい解析やTaskを作成していない。AIの意味判断の精度は固定応答の検証とは区別する。
