# AWOP-03-17: 仕様と影響範囲の確認モーダルを整える

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/03-request-contract.md 6.4、利用者追加指示
- 対応AC：該当なし
- 依存：AWOP-03-16

## 目的

仕様が用意された同じチャットから仕様と影響範囲を開き、モーダル内で読みやすく確認できるようにする。

## Write Scope

- Web: `src/app/request-contract-approval.tsx`、`src/app/request-contract-approval.module.css`。
- Web: `src/app/request-impact-analysis.tsx`、`src/app/request-impact-analysis.module.css`。
- Web: `src/app/request-review-dialog.tsx`、`src/app/request-review-dialog.module.css`。
- 上記の既存Test、Ticket索引、該当要件、Summary、局所Acceptance Artifact。

## 対象

既存の色・書体に合わせて、モーダルのヘッダー、本文スクロール、承認フッターを統一する。仕様は目的・条件・対象の順で整理し、影響範囲はRepositoryと判断を含む展開可能な一覧で確認する。仕様のチャットに「タスクの仕様を確認」「影響範囲を確認」を並べ、後者のクリックで取得とモーダル表示を開始する。

## 対象外

自動分析、Server／Runner変更、仕様やTaskの自動変更・承認、Commit・Push。

## 受け入れ条件

- [x] 独立した「影響を確認」と影響結果準備のチャットを削除し、仕様準備のチャットに両方の確認操作を表示する。
- [x] 影響モーダルを最初のクリックで開き、取得中・失敗・再確認・成功をモーダル内で表示する。再確認は同じ操作IDを保持する。
- [x] 長い仕様やPathを読めるレイアウトにし、画面幅に対応する。承認操作、Escape・Tab・フォーカス復元は維持する。
- [x] 局所Test・型検査・Lint・表示確認を行い、既存差分を保持して稼働Webへ反映する。

## 検証

- [x] 既存の影響確認UI・API、仕様会話UI、承認回帰。
- [x] 型検査、変更Lint、差分確認、読み取り専用レビュー。
- [x] Desktop・狭い画面のモーダル表示確認。

## 完了結果

影響UI14件・API3件、仕様／承認31件、会話UI19件が成功。閉じて再表示しても再分析しないこと、仕様更新時の古い結果拒否、通信停止時の同じ操作の再確認、展開項目のTab操作を検証した。型検査・変更Lint・差分確認・読み取り専用レビューも成功。

実コンポーネントとCSSを使った読み取り専用Fixtureで、960pxと390pxの仕様・影響範囲のモーダル表示を確認した。既存Source／Test9ファイルを変更前保存・hash照合付きで稼働Webへ反映。Server／Runner・配布物は変更せず、実AIの新しい分析、承認、Task作成、Commit・Pushは行っていない。

追加の表示整理では「許可しない範囲」を非表示にし、「許可する範囲」を「変更対象」へ変更した。影響評価のない旧形式でもRepository名を取得し、取得できない場合もUUIDへ戻さない。契約の禁止範囲や内部IDは保持する。追加の否定系を含む仕様／承認33件、型検査・Lint・差分確認が成功し、対象3ファイルを変更前保存とhash照合付きで稼働Webへ反映した。
