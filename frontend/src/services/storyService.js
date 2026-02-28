export const getStories = async () => {
    return [
        {
            id: 'story-1',
            title: 'The Song of the Spindle',
            author: 'Lakshmi Bai',
            role: 'Spinner, 45 years',
            avatar: 'https://ui-avatars.com/api/?name=Lakshmi+Bai&background=random',
            date: '2023-11-15',
            content: 'Thinking of the rhythm of the charka, I remember my grandmother singing songs of the rain while spinning. The wool holds the memory of those monsoons.',
            audioUrl: '#', // Placeholder
            image: 'https://placehold.co/600x400?text=Spinning+Wheel',
            tags: ['Heritage', 'Music'],
            linkedBatches: ['batch-1739...']
        },
        {
            id: 'story-2',
            title: 'The Gongadi Blanket',
            author: 'Ramesh Kuruba',
            role: 'Weaver, 52 years',
            avatar: 'https://ui-avatars.com/api/?name=Ramesh+Kuruba&background=random',
            date: '2023-12-02',
            content: 'A Gongadi is not just a blanket; it is a shield. It protects the shepherd from the sun, the rain, and the thorns. We weave it with prayer.',
            audioUrl: '#',
            image: 'https://placehold.co/600x400?text=Gongadi+Weaving',
            tags: ['Craft', 'Protection'],
            linkedBatches: []
        },
        {
            id: 'story-3',
            title: 'Migration Paths',
            author: 'Community Elder',
            role: 'Pastoralist',
            avatar: 'https://ui-avatars.com/api/?name=Elder&background=random',
            date: '2024-01-10',
            content: 'We follow the black soil. Where the sheep go, the land heals. This wool has traveled 400 kilometers before it reached your hands.',
            audioUrl: '#',
            image: 'https://placehold.co/600x400?text=Sheep+Flock',
            tags: ['Nature', 'Journey'],
            linkedBatches: []
        }
    ];
};
