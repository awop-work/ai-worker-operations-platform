# decision-review-cp-api-semantic-candidate 実行Summary

- Task: decision-review-cp-api-semantic-candidate
- Worker: slot-1
- Attempt: 00198d9b-cfff-488d-9ac9-127a11be31af
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-27T14:20:00.582Z

## 実行結果

候補は現行実装の検証順序と応答を維持しているように見えるが、DraftとHistoryの分割は責務を十分に明確化しておらず、このまま製品へ適用する候補としては推奨しない。従来の実装試行とレビュー指摘、および318ケースの内訳は提示されていないため、それらを含む最終判断は未完了。

## 変更Path

- なし

## 検証

- 現行ファイルと指定候補のSHA-256照合および差分の読み取り: 一致。Draftの現行は84e950acb9749228c2633e85f713be8299a2ffbe65c483772a7a5119c06c1293、候補は13ce035ba72162ca9cda50eafaa4cc63e0d1a5d04d159dd4b50f84a0a3736529。Membershipの現行は42344d590b2676acf6bf936367307e30886ccd844ac0d5385702f97e9a2c0911、候補はf5039c9990a4b343d05487ac89d383c95f049c9dfdafd5ce551bfefd5eb48350。
- 既存テスト、要件、候補と現行の静的照合: 読み取りのみ実施。テスト、型検査、lint、build、DB、ネットワークは実行していない。コーディネーターによるstrict typecheck、対象lint、27テスト、318件の結果・descriptor trace比較の成功は提供された報告であり、独立に実行・確認していない。

## Findings

- 報告（未検証）: 設計上の要対応: src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts の候補は、元のOR列を複数の無名guardに分けたが、Project・Draft identity、source、lifecycle、actor、root version、timestamp、contentの検証責務が全体として明示されたわけではない。例えばsourceに属するbaseMapRootVersionはactorの後に独立して置かれ、Historyもactorをhistory IDとまとめる一方、reason、content、timestampは単発guardである。将来sourceや履歴の検証条件を変更する際に、関連条件の所在を引き続き全体から探す必要がある。順序を変えずに各まとまりの意味を明示できない場合は、機械的な分割を減らす方がよい。
- 報告（未検証）: コメントの正確性: 同Draft候補の「sourceを特定してからlifecycleを読む」というコメントは、source guardより前にcontentをparseし日時も読み取る実際の順序や、sourceのbaseMapRootVersionがlifecycle・actorの後に評価されることを説明しない。source全体についての順序保証と誤解されない表現にするか、コメントを除くことを提案する。これは挙動上の新規欠陥ではない。
- 報告（未検証）: Membership候補のparseMembershipIdentityとparseMembershipRoleStateは、それぞれuserId・displayNameとroleKey・statusの検証済み値を返すため、単なるboolean wrapperではなく責務名も具体的である。ただし各helperは一度しか使われず、対象ファイル内で定義と呼び出しを往復する費用が増える。Project一致、version、isProjectCreatorを含めた投影全体の読みやすさと比較し、この抽出を残す価値は判断が分かれる。
- 報告（未検証）: 静的な等価性: Draftは先行するProject・Draft identityとcontent・日時の読み込みを維持し、その後のsource識別子、status・version、actor、baseMapRootVersion、submittedAt・confirmedAt、createdAt・updatedAt、contentの全operandを同順に短絡評価する。baseMapRootVersionは従来どおり検証で最大3回、成功時の出力でさらに1回descriptorを読む。Historyもparent一致後にhistory ID、actor、action、beforeStatus、afterStatus、draftVersion、reason、before・after content、createdAtを同順に評価し、成功時の再読み込みを維持する。reasonとbaseSourceDigestは従来どおり検証されるが応答には含まれない。
- 報告（未検証）: MembershipはprojectId、userId、displayName、roleKey、status、version、isProjectCreatorを同順に各1回先読みしてからProjectを照合し、identity、role/state、version、creator flagを元の順に検証する。候補の中間オブジェクトは検証済みの元の値を保持し、spread後の応答プロパティ順はuserId、displayName、roleKey、status、version、isProjectCreatorのまま、最終オブジェクトもfreezeされる。通常のJavaScript組み込み動作を前提とする静的比較では、新たな値・エラー・descriptor回数の差を生む具体的な入力は見つからなかった。
- 報告（未検証）: 既存の要求上、Projectはデータ分離単位であり、DraftはRepository別の解析結果でAdminの確定を要する。Membershipの固定RoleとProject作成者の保護も規定されている（requirements/02-project-access.md、requirements/08-maps.md）。対象serializerは個々の形状・列挙値を検証するもので、statusとactor・日時やcreatorとroleの組合せを新たに検証していない。候補もこの既存の受理範囲を維持しており、新しい組合せ制約を今回のレビューで要求する根拠は確認できない。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts はDraftのProject scope、編集・提出・確定、stale、危険なcontentを確認し、tests/project-members/awop-09-19-c16-membership-read.test.ts は正常な投影、認可拒否、認可結果の異常を確認する。これらだけでは各projection operand、descriptor trace、freeze、プロパティ順の網羅を示せない。提供された318ケースの結果は補強材料だが、ケース一覧・出力・比較方法は提示されておらず、網羅範囲を独立に評価できない。
- 報告（未検証）: 候補差分に置換後の明らかな未使用旧経路は見当たらない。Membershipのhelper追加は既存の投影処理と同じ変更理由に属し、現時点で別ファイルへの分割を求める根拠はない。

## Follow-up

- 元の部分的な実装試行d7910e94の報告と既存レビュー指摘を提示し、今回の所見と照合する。これらは確認できておらず、取り消し・上書きしていない。
- 318ケースの比較対象、ケース一覧、descriptor traceと結果の記録を提示する。特に複数条件の同時失敗、可変descriptor、baseMapRootVersionの反復読み込み、Membership応答のプロパティ順とfreezeを確認する。
