# remaining-mixed-guards-web-protocol-audit 実行Summary

- Task: remaining-mixed-guards-web-protocol-audit
- Worker: slot-3
- Attempt: cef730c6-2ef3-4a8f-a2f2-b6a942541170
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-10-30T13:58:09.706Z

## 実行結果

差分中に、独立した状態・所有権・権限・内容の判断が同じ guard に残る箇所を確認した。読み取り専用で調査し、ファイルは変更していない。Protocol の大規模な移動差分は全条件を個別に追跡できていないため、網羅的な監査結果ではない。

## 変更Path

- なし

## 検証

- git status、git diff、git diff main...HEAD、対象箇所の読み取り: Web の未コミット差分と Protocol の main からのブランチ差分を確認。テスト、ビルド、書き込み、ネットワーク接続は契約に従い実行していない。

## Findings

- 報告（未検証）: Web: src/app/human-gates/HumanGates.tsx:583、:596、:614、:617 は、現在の画面の所有権、snapshot・selection の存在、pending 状態、選択 gate の存在と送信可否を混在させている。各操作で必要な条件を順番に独立した早期 return に分けると、状態追加時にどの判断を変更するか追いやすい。event.preventDefault() の位置、現行の評価順、存在確認後にだけ gate と actorContext を読む短絡動作を維持する。
- 報告（未検証）: Web: src/app/project-settings/project-settings.tsx:801 は、削除セッションの状態、request 所有権、project identity、操作権限を一つの guard にまとめている。ready 判定後に所有権、project、権限を順に確認する局所的な guard chain が候補。ready でないときに removal.request を読まないことと、以降の eligibility 判定・API 呼び出しの順序を保持する。
- 報告（未検証）: Web: src/app/project-settings/project-settings.tsx:841 は、再取得した project identity、参加者一覧の可用性、削除対象が残っているかを一つの失敗条件にまとめている。それぞれ同じ SETTINGS_UNAVAILABLE 遷移に至る guard として順に分ければ、再取得結果の検証軸を独立して変更できる。available でない一覧の items を評価しないこと、エラー遷移と focus の挙動を維持する。
- 報告（未検証）: Web: src/app/project-settings/project-settings.tsx:1207 は、設定の存在、publication lifetime の有効性・所有者、保存中状態、権限、version の存在を混在させている。存在確認、lifetime、pending、権限、version の順に局所的に分けると、保存開始条件を個別に追える。sequence の更新と saving の publish はすべての guard の後に残す。
- 報告（未検証）: Web: src/app/task-finalizer/TaskFinalizerControls.tsx:157 と :161 は、lifetime の存在・scope・pending と、未完了操作の存在・開始時 validation をそれぞれ混在させている。各判断を順に分けることを推奨する。lifetime が null の場合の参照防止、validation の評価順、pending の同期 publish と API 実行の順序は維持する。
- 報告（未検証）: Web: src/app/project-maps/project-maps-logic.ts:654 は、選択 repository の不在時に draft、code graph、impact map が存在してはならないという複数の内容制約をまとめている。repository 不在の分岐内で各内容を順に検証すると、各 projection の制約を独立して把握できる。同じ parse error、現行の評価順および後続の draft 状態・repository identity 検証を保持する。
- 報告（未検証）: Protocol: runner-api/code-graph-contract.ts:77 は、抽出された assertAnalyzedEdgeBinding 内に source path の解析済み確認と source・target endpoint の存在確認を残している。path と両 endpoint を順に検証すると、それぞれの不変条件を独立して追える。invalid() の呼び出し、Set の参照順、後続の relationKind・referenceKind 検証順を保持する。
- 報告（未検証）: Protocol: runner-api/task-decision-answer.ts:359 は notification 種別、answer binding、選択肢の内容検証を一つの guard に残している。種別、binding、choices の順に同じ failure() を返す guard に分けることを推奨する。種別確認前に decision を参照せず、binding 不一致時に choices.includes を評価しないことを維持する。
- 報告（未検証）: 対象外と判断した例: src/app/runner-settings/runner-settings-logic.ts の reconnecting と reconnectStatus の組合せは、同一の接続状態の整合性を表す判断であり、条件数だけを理由に分割する必要はない。Protocol の object/null 確認や enum 候補の列挙も、それぞれ単一の型・値域検証として扱った。
- 報告（未検証）: 確認範囲の限界: 要件の正本に対する機能適合や実行時の同値性は検証していない。移動された Protocol の大規模な contract ファイルを含め、差分の全 guard について完了を主張するには追加の読み取りレビューが必要。

## Follow-up

- Protocol の移動された contract ファイルについて、元のコードとの移動対応を確認しながら残りの条件を個別に監査する。
