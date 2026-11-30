# test-case-audit2-cp-request-intake-integration 実行Summary

- Task: test-case-audit2-cp-request-intake-integration
- Worker: slot-1
- Attempt: 8dec0199-1cb2-47ec-9161-dfdd0e0f199f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-18T17:11:41.750Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認し、一部の宣言について要件・テスト本体・製品経路を照合した。残りは本体、製品経路または近接テストとの照合が不足しているため未判定とした。DBと実アプリは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。
- CASE|tests/integration/request-intake-conversation.test.ts|193|残す|Web開始後のCLI質問・回答から仕様保存までが壊れると、回答や承認待ち状態が失われる。|同テスト:193、src/control-server/request/request-intake-result-ingress.ts:268、requirements/03-request-contract.md:70: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|228|残す|構造化判断を含まない旧形式の返信と並行再配送で、会話表示や一度だけの適用が壊れる。|同テスト:228、src/control-server/persistence/request-conversation-operation-repository.ts:893、requirements/03-request-contract.md:70: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|243|残す|配送後の権限・世代・会話・Map変更により結果が古くなった場合、再検証が壊れると失効済み結果を適用する。|同テスト:242、src/control-server/request/request-intake-result-ingress.ts:148、requirements/03-request-contract.md:86: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|273|残す|結果処理の予約期限切れと再取得が競合すると、旧処理者が新処理者と重複して変更する。|同テスト:273、src/control-server/persistence/request-conversation-operation-repository.ts:893、同:1148: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|296|残す|質問のDB保存失敗時に状態遷移と受領記録が残ると、質問がないまま処理済みになる。再試行時の復旧も必要。|同テスト:296、src/control-server/request/request-intake-result-ingress.ts:102、src/control-server/persistence/request-conversation-operation-repository.ts:1168: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|317|残す|構造化質問結果の並行再配送時に重複排除が壊れると、同じ質問を複数保存する。228行は旧形式テキストであり質問保存を確認しない。|同テスト:317、同:228、src/control-server/persistence/request-conversation-operation-repository.ts:1148: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|329|残す|未回答、範囲外RepositoryやEvidence、古いRequest、別所有者・Projectの結果を誤って受理すると、不正な仕様を保存する。|同テスト:328、src/control-server/request/request-intake-result-ingress.ts:232、requirements/03-request-contract.md:78: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|373|残す|結果適用とメッセージ追加またはMembership失効が並行すると、検証後の変更を見落として古い権限や意図で結果を適用する。|同テスト:371、src/control-server/request/request-intake-result-ingress.ts:105、同:110: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|409|未判定|既存Draftの再提出時の影響と代替テストの比較が不足。|同テスト:409: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|423|未判定|Version保存失敗時の各ロールバック対象と近い障害注入テストの比較が不足。|同テスト:423: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|511|未判定|認証なし表示の経路と他の認証テストの比較が不足。|同テスト:511: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|531|未判定|既存Planに対する結果の各条件と永続化結果の照合が不足。|同テスト:531: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|684|未判定|Provider別の実行範囲と近い統合テストとの比較が不足。|同テスト:684: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|768|未判定|Provider失敗条件と製品の安全停止経路の照合が不足。|同テスト:768: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|803|未判定|失効条件ごとの結果拒否と他の失効テストとの比較が不足。|同テスト:803: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|829|未判定|旧permission projectionが到達可能な条件と現在の認可経路の照合が不足。|同テスト:829: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|840|未判定|再接続時の結果引継ぎと近い再配送テストの比較が不足。|同テスト:840: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|856|未判定|再接続時の最新返信選択と代替テストの比較が不足。|同テスト:856: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|879|未判定|再接続を拒否する各失効条件と製品経路の照合が不足。|同テスト:879: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|905|未判定|別Requestの質問への回答保存と近い境界テストとの比較が不足。|同テスト:905: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|913|未判定|Runner待機中の回答状態と表示経路の照合が不足。|同テスト:913: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|927|未判定|古い結果と保存済み回答の組合せ、および代替テストの照合が不足。|同テスト:927: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|944|未判定|未回答時の返信公開とDraft保留について329行との具体的な比較が不足。|同テスト:944、同:329: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|952|未判定|旧ContextのEvidence検証と現行製品経路の到達可能性の照合が不足。|同テスト:952: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|962|未判定|既存データ移行の前提と制約を確認する実装・近接テストの照合が不足。|同テスト:962: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1026|未判定|参照専用RepositoryとMap不在時の保存範囲を製品経路に沿って確認できていない。|同テスト:1026: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1044|未判定|v3の各拒否条件と永続化前の検証経路の照合が不足。|同テスト:1044: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1084|未判定|impactAnalysis欠落時の検証と近い不正入力テストの比較が不足。|同テスト:1084: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1128|未判定|保存済み影響解析の再読込と再送時の副作用を近接テストと比較できていない。|同テスト:1128: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1151|未判定|OfflineとSession変更後の影響解析表示経路の照合が不足。|同テスト:1151: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1162|未判定|旧Versionの影響解析不在を扱う互換経路と移行前提の照合が不足。|同テスト:1162: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1172|未判定|影響解析が古くなる各変更条件と現在性判定の照合が不足。|同テスト:1172: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1203|未判定|Restore後の世代判定と手動解析を投入しないことの代替検証が不足。|同テスト:1203: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1224|未判定|障害注入の各位置と仕様・影響解析・結果の原子性を423行などと比較できていない。|同テスト:1224、同:423: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1250|未判定|不正Map参照時の仕様とMetadataの保存拒否経路の照合が不足。|同テスト:1250: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1278|未判定|影響解析の再接続結果の引継ぎと重複防止を近接テストと比較できていない。|同テスト:1278: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1305|未判定|DB外部キーによるProject境界と並行挿入の製品上の到達条件の照合が不足。|同テスト:1305: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1347|未判定|新しい解析投入後の古い結果拒否と代替テストの比較が不足。|同テスト:1347: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1368|未判定|影響解析結果を拒否する各変更条件と現在性検証の照合が不足。|同テスト:1368: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1407|未判定|手動影響解析におけるGraph選択とRequest状態維持の経路照合が不足。|同テスト:1407: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1447|未判定|手動影響解析の各失効条件と仕様書込み防止の照合が不足。|同テスト:1447: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1461|未判定|手動解析と通常返信の同時待機表示、および代替テストの照合が不足。|同テスト:1461: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1473|未判定|旧Versionの発行済みCommandの互換条件と現行受信経路の照合が不足。|同テスト:1473: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1490|未判定|大きなMapの末尾参照が永続化される条件と近い上限テストの比較が不足。|同テスト:1490: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1528|未判定|Repository利用可否の各理由と表示経路の照合が不足。|同テスト:1528: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1578|未判定|通常発言による複数質問解決と1722行の具体的な重複比較が不足。|同テスト:1578、同:1722: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1593|未判定|各判断種別での通常回答の解決とDraft非作成の経路照合が不足。|同テスト:1593: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1606|未判定|不正な回答参照の各条件と質問解決拒否の経路照合が不足。|同テスト:1606: 未判定
- CASE|tests/integration/request-intake-conversation.test.ts|1637|残す|通常会話による複数質問の解決後にVersion保存が失敗すると、質問だけ解決済みになり仕様が失われ得る。|同テスト:1637、src/control-server/request/request-intake-result-ingress.ts:268、同:386、requirements/03-request-contract.md:78: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1663|残す|承認後のPlan結果受信までに権限やEvidenceが失効した場合、再検証が壊れると不正なTask Planを保存する。|同テスト:1662、同:1711、requirements/03-request-contract.md:197: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1722|残す|通常会話の回答から承認、固定ProviderのPlan結果、初期Task作成までの接続が壊れると、仕様は保存されても利用者が計画を得られない。|同テスト:1722、同:1753、同:1804、requirements/03-request-contract.md:70: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1820|残す|一部だけ回答済みの状態でDraftを提案した際、部分解決を確定すると未回答が隠れ、仕様保存の前提が崩れる。|同テスト:1820、src/control-server/request/request-intake-result-ingress.ts:466、requirements/03-request-contract.md:78: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1839|残す|RunnerがOfflineで保存だけ成功したメッセージを完了扱いすると、利用者が未送信に気付かない。|同テスト:1839、src/control-server/request/conversation-reply-recovery.ts:62、requirements/03-request-contract.md:80: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1868|残す|会話が空の状態のGETでメッセージやCommandを作ると、読取だけで意図しない処理が発生する。|同テスト:1868、src/control-server/request/conversation-reply-recovery.ts:49、同:115、requirements/03-request-contract.md:82: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1874|残す|未送信メッセージの並行再送で重複Commandを作ると、同一入力に対するAI処理が複数走る。|同テスト:1874、src/control-server/request/conversation-reply-recovery.ts:118、requirements/03-request-contract.md:82: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1898|残す|元の送信キーをContext変更後に再利用した際、既存Commandを書き換えると同じ操作の内容が変わり、別本文も誤って受理され得る。|同テスト:1898、src/control-server/request/request-plan-control.ts:1531: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1912|残す|処理中にRunnerがOfflineまたはSession終了しただけで新規操作を作ると、元の処理と重複し得る。|同テスト:1911、src/control-server/request/conversation-reply-recovery.ts:62、requirements/03-request-contract.md:80: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1926|残す|新しい意図、Request更新、所有者・権限・世代や対象メッセージの変更後に古い入力を再送すると、失効済み操作や他人の操作を実行し得る。|同テスト:1925、src/control-server/request/conversation-reply-recovery.ts:27、同:118、requirements/03-request-contract.md:82: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1946|残す|再送CommandのDB保存に失敗した際、保存済みメッセージの未送信状態を失うと利用者が再試行できない。|同テスト:1946、src/control-server/request/conversation-reply-recovery.ts:118、requirements/03-request-contract.md:82: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1965|残す|承認待ち中の通常会話またはその再送にIntake Contextを付けると、保存済み仕様を前提とする会話で再度Intake処理が走り得る。|同テスト:1964、src/control-server/request/request-plan-control.ts:1531: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|1988|残す|保存済み回答に対応する質問が一意でない場合に無条件再送すると、別の質問への回答として処理し得る。|同テスト:1987、src/control-server/request/conversation-reply-recovery.ts:109、requirements/03-request-contract.md:82: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|2007|残す|旧形式Commandとメッセージの対応が確定できない場合に再送すると、既存処理と重複し得る。一致を証明できる場合は既存処理を再利用する。|同テスト:2006、src/control-server/request/conversation-reply-recovery.ts:62、requirements/03-request-contract.md:82: 静的照合

## Findings

- 報告（未検証）: 確認済みの宣言には、削除可能と結論できるものを確認していない。未判定は削除不可という判定ではない。
- 報告（未検証）: 一部のテスト本文と近接テストの照合が不足しているため、全62宣言の削除可否判断は完了していない。

## Follow-up

- 未判定の各宣言について、テスト本体の条件とDB観測、対応する製品経路、必要な近接テストを読み、同じ形式で判定を完了する。
