import { Square } from "../common/Square/Square";
import { Action } from "../lib/Action/Action";
import { isString } from "../lib/utils/typeguard/is-primitive";
import { makeIsTypedArray } from "../lib/utils/typeguard/is-typed-array";
import { makeIsShape } from "../lib/utils/typeguard/is-shape";
import { useQuery } from "../lib/utils/hooks/use-query";
import { Text } from "../lib/Text";
import { Flex } from "../lib/Flex";
import { useInterval } from "../lib/utils/hooks/use-interval";
import { Button } from "../lib/Button/Button";
import * as React from 'react';

const isRandomResponseClueShape = makeIsShape({
		clue: isString,
		response: isString,
		category: isString,
});

type GuardedType<Func> = Func extends (obj: any) => obj is infer T ? T : never;

const isRandomResponseShape = makeIsShape({
		easy_clues: makeIsTypedArray(isRandomResponseClueShape),
		medium_clues: makeIsTypedArray(isRandomResponseClueShape),
		hard_clues: makeIsTypedArray(isRandomResponseClueShape),
});

type RandomResponse = GuardedType<typeof isRandomResponseShape>;
type RandomResponseClue = GuardedType<typeof isRandomResponseClueShape>;

type Difficulty = 'easy' | 'medium' | 'hard';

const DIFFICULTIES = ['easy', 'medium', 'hard'] satisfies Difficulty[];
		
export const PageRandom = () => {
		const randomContentResponse = useQuery({
				path: '/api/random',
				validator: isRandomResponseShape,
		});
		return <Square><PageRandomContent randomContentResponse={randomContentResponse} /></Square>
}

const PageRandomContent = ({randomContentResponse}: {randomContentResponse: {data: RandomResponse | null; isLoading: boolean}}) => {
		const [difficulty, setDifficulty] = React.useState<Difficulty | null>(null);
		const [clue, setClue] = React.useState<RandomResponseClue | null>(null);
		const [isResponseShown, setIsResponseShown] = React.useState<boolean>(false);
		const [secondsRemaining, setSecondsRemaining] = React.useState<number>(10);
		React.useEffect(() => {
				if (secondsRemaining == 0) {
						window.location.reload();
				}
		}, [secondsRemaining]);

		const decrementSecond = React.useCallback(() => {
				setSecondsRemaining((prev) => prev - 1);
		}, [setSecondsRemaining]);

		useInterval(decrementSecond, 1000, {enabled: isResponseShown});

		const randomContent = randomContentResponse.data;
		console.log(randomContentResponse);
		if (randomContent == null && !randomContentResponse.isLoading) {
				return <Text variant="title" text="Sorry, something went wrong" />
		}
		if (difficulty == null) {
				return (<Flex direction="column" align="center">
								<Text variant="title" text="Choose a difficulty" />
								<Flex direction="row">{DIFFICULTIES.map((diff) => <OptionSquare key={diff} text={diff} onClick={() => {setDifficulty(diff); console.log(diff)}} />)}</Flex>
								</Flex>
					   )
		}
		const clues = difficulty === 'easy' ? randomContent.easy_clues : difficulty === 'medium' ? randomContent.medium_clues : randomContent.hard_clues;
		if (clue == null) {
				return (<Flex direction="column" align="center">
						<Text variant="title" text="Choose a category" />
						<Flex direction="row">{clues.map((c) => <OptionSquare key={c.category} text={c.category} onClick={() => setClue(c)} />)}</Flex>
						</Flex>
					   )
		}
		return (
				<Flex direction="column" align="center">
				<Text variant="title" text={clue.category} />
				<Text variant="secondary" text="(Please read the clue and give your response out loud)" />
				<Text variant="primary" text={clue.clue} />
				{!isResponseShown ? 
				<OptionSquare text="Reveal Answer" onClick={() => setIsResponseShown(true)} />
				: <>
				  <Text text={clue.response} />
				  <OptionSquare text={`Reset (${secondsRemaining})`} onClick={() => window.location.reload()} />
				</>}
				</Flex>
		)
}

const OptionSquare = ({ text, onClick }: {text: string; onClick: () => {}}) => {
		return <Action onClick={onClick}><div style={{display: 'flex', flexDirection: "column", alignItems: "center", justifyContent: "center", border: "1px solid white", minWidth: "300px", maxWidth: "10vw", height: "10vh"}}>{text}</div></Action>
}
