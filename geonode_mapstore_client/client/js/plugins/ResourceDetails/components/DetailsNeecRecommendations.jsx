/*
 * Copyright 2026, National Environmental Emergencies Centre (NEEC)
 * All rights reserved.
 */
import React, { useEffect, useState } from 'react';
import DOMPurify from 'dompurify';
import PropTypes from 'prop-types';
import isEmpty from 'lodash/isEmpty';

import Message from '@mapstore/framework/components/I18N/Message';
import FlexBox from '@mapstore/framework/components/layout/FlexBox';
import Text from '@mapstore/framework/components/layout/Text';
import Loader from '@mapstore/framework/components/misc/Loader';

const DetailsNeecRecommendations = ({ fields }) => {
    const resource = fields || {};
    const [recommendations, setRecommendations] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const datasetName = resource?.name ||
        (typeof resource.alternate === 'string' ? resource.alternate.split(':').pop() : null);

    useEffect(() => {
        let isMounted = true;

        if (datasetName && resource?.resource_type === 'dataset') {
            setLoading(true);
            setError(null);

            fetch(`/geocms-proxy/${encodeURIComponent(datasetName)}/`, {
                method: 'GET',
                credentials: 'same-origin',
                headers: {
                    'Accept': 'application/json'
                }
            })
                .then((response) => {
                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}`);
                    }
                    return response.json();
                })
                .then((data) => {
                    if (isMounted) {
                        setRecommendations(Array.isArray(data) ? data : []);
                        setLoading(false);
                    }
                })
                .catch((err) => {
                    if (isMounted) {
                        setError(err.message);
                        setLoading(false);
                    }
                });
        }

        return () => {
            isMounted = false;
        };
    }, [datasetName, resource?.resource_type]);

    // Additional security measure: Do not return anything unless it is a dataset
    if (resource?.resource_type !== 'dataset') {
        return null;
    }

    if (loading) {
        return (
            <FlexBox centerChildren className="_padding-tb-md">
                <Loader size={30} />
            </FlexBox>
        );
    }

    if (error) {
        return (
            <FlexBox column gap="xs" className="_padding-tb-md">
                <Text fontSize="sm" className="text-danger">
                    <Message msgId="gnviewer.neecRecommendations.error" />
                </Text>
            </FlexBox>
        );
    }

    if (isEmpty(recommendations)) {
        return (
            <FlexBox column gap="xs" className="_padding-tb-md">
                <Text fontSize="sm">
                    <Message msgId="gnviewer.neecRecommendations.empty" />
                </Text>
            </FlexBox>
        );
    }

    const rawHtmlNeecRecommendation = recommendations[0]?.neec_recommendations || '';
    const cleanHtmlNeecRecommendation = DOMPurify.sanitize(rawHtmlNeecRecommendation);
    const rawHtmlDataUsagePermission = recommendations[0]?.data_usage_permission || '';
    const cleanHtmlDataUsagePermission = DOMPurify.sanitize(rawHtmlDataUsagePermission);

    // Utility function for formatting the content that will be displayed in the panel
    const RecommendationSection = ({ msgId, htmlContent }) => {
        // If the content is empty (or contains only spaces), nothing is displayed at all
        if (!htmlContent || !htmlContent.trim()) {
            return null;
        }

        return (
            <FlexBox column gap="xs">
                <Text fontSize="sm" strong>
                    <Message msgId={msgId} />
                </Text>
                <Text fontSize="sm">
                    <div
                        className="gn-neec-html-content"
                        style={{ fontWeight: 'normal' }}
                        dangerouslySetInnerHTML={{ __html: htmlContent }}
                    />
                </Text>
            </FlexBox>
        );
    };

    // Utility function to check whether an HTML block contains actual text
    const hasContent = (html) => {
        if (!html) return false;
        return html.replace(/<[^>]*>|&nbsp;/g, '').trim().length > 0;
    };

    // Check whether at least one of the two fields contains data
    const hasAnyRecommendation =
        hasContent(cleanHtmlNeecRecommendation) ||
        hasContent(cleanHtmlDataUsagePermission);

    return (
        <FlexBox column gap="sm" className="gn-details-neec-recommendations _padding-tb-md">
            {hasAnyRecommendation ? (
                <>
                    <RecommendationSection
                        msgId="gnviewer.neecRecommendations.neecRecommendation"
                        htmlContent={cleanHtmlNeecRecommendation}
                    />
                    <RecommendationSection
                        msgId="gnviewer.neecRecommendations.dataUsagePermission"
                        htmlContent={cleanHtmlDataUsagePermission}
                    />
                </>
            ) : (
                <Text fontSize="sm" className="text-muted">
                    <Message msgId="gnviewer.neecRecommendations.empty" />
                </Text>
            )}
        </FlexBox>
    );
};

DetailsNeecRecommendations.propTypes = {
    fields: PropTypes.object
};

DetailsNeecRecommendations.defaultProps = {
    fields: {}
};

export default DetailsNeecRecommendations;
